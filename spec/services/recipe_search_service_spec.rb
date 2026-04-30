require "rails_helper"

RSpec.describe RecipeSearchService do
  describe "#call" do
    context "input sanitization" do
      it "splits comma-separated query into terms" do
        create(:recipe, ingredients: "chicken breast, garlic")
        result = described_class.new(q: "chicken, garlic").call
        expect(result[:recipes].first.title).to eq("Test Recipe")
      end

      it "strips HTML tags from query terms" do
        result = described_class.new(q: "<b>chicken</b>, <script>garlic</script>").call
        expect(result[:terms]).to eq(["chicken", "garlic"])
      end

      it "limits to 10 terms maximum" do
        create(:recipe, ingredients: "a")
        terms = (1..15).map { |i| "term#{i}" }.join(", ")
        result = described_class.new(q: terms).call
        expect(result[:terms].length).to be <= 10
      end

      it "truncates terms longer than 50 characters" do
        create(:recipe, ingredients: "chicken")
        long_term = "a" * 100
        result = described_class.new(q: long_term).call
        expect(result[:terms].first.length).to be <= 50
      end

      it "strips blank terms" do
        create(:recipe, ingredients: "chicken")
        result = described_class.new(q: "chicken, , ,  ").call
        expect(result[:terms]).to eq(["chicken"])
      end
    end

    context "weighted scoring" do
      it "scores first term higher than later terms" do
        recipe = create(:recipe, ingredients: "chicken breast, garlic, lemon")
        result = described_class.new(q: "chicken, lemon").call
        expect(result[:recipes].first.match_score).to eq(3) # chicken=2, lemon=1
      end

      it "returns only matching recipes" do
        create(:recipe, title: "Chicken Soup", ingredients: "chicken, water")
        create(:recipe, title: "Chocolate Cake", ingredients: "chocolate, flour")
        result = described_class.new(q: "chicken").call
        expect(result[:recipes].map(&:title)).to eq(["Chicken Soup"])
      end

      it "returns empty when no ingredients match" do
        create(:recipe, ingredients: "pasta, tomato")
        result = described_class.new(q: "sushi").call
        expect(result[:recipes]).to be_empty
      end
    end

    context "min_match filter" do
      it "filters recipes matching fewer than min_match terms" do
        create(:recipe, title: "Full Match", ingredients: "chicken, garlic, lemon")
        create(:recipe, title: "Partial Match", ingredients: "chicken, butter")
        result = described_class.new(q: "chicken, garlic, lemon", min_match: 3).call
        expect(result[:recipes].map(&:title)).to eq(["Full Match"])
      end
    end

    context "time filters" do
      it "filters by max_cook_time" do
        create(:recipe, title: "Quick", cook_time: 15)
        create(:recipe, title: "Slow", cook_time: 120)
        result = described_class.new(max_cook_time: 30).call
        expect(result[:recipes].map(&:title)).to eq(["Quick"])
      end

      it "filters by max_prep_time" do
        create(:recipe, title: "Easy", prep_time: 5)
        create(:recipe, title: "Complex", prep_time: 60)
        result = described_class.new(max_prep_time: 10).call
        expect(result[:recipes].map(&:title)).to eq(["Easy"])
      end
    end

    context "sorting" do
      it "sorts by ratings descending with NULLS LAST" do
        create(:recipe, title: "Good", ratings: 4)
        create(:recipe, title: "Best", ratings: 5)
        create(:recipe, title: "No Rating", ratings: nil)
        result = described_class.new(sort: "ratings", order: "desc").call
        expect(result[:recipes].map(&:title)).to eq(["Best", "Good", "No Rating"])
      end

      it "sorts by cook_time ascending with NULLS LAST" do
        create(:recipe, title: "Slow", cook_time: 60)
        create(:recipe, title: "Fast", cook_time: 10)
        create(:recipe, title: "Unknown", cook_time: nil)
        result = described_class.new(sort: "cook_time", order: "asc").call
        expect(result[:recipes].map(&:title)).to eq(["Fast", "Slow", "Unknown"])
      end
    end
  end
end
