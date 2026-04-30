require "rails_helper"

RSpec.describe RecipeSearchService do
  def search(params = {})
    described_class.new(params).call
  end

  def recipe_titles(result)
    result[:recipes].map(&:title)
  end

  describe "#call" do
    context "input sanitization" do
      it "splits comma-separated query into terms" do
        create(:recipe, ingredients: "chicken breast, garlic")
        result = search(q: "chicken, garlic")
        expect(result[:recipes].first.title).to eq("Test Recipe")
      end

      it "strips HTML tags from query terms" do
        result = search(q: "<b>chicken</b>, <script>garlic</script>")
        expect(result[:terms]).to eq([ "chicken", "garlic" ])
      end

      it "limits to 10 terms maximum" do
        create(:recipe, ingredients: "a")
        terms = (1..15).map { |i| "term#{i}" }.join(", ")
        result = search(q: terms)
        expect(result[:terms].length).to be <= 10
      end

      it "truncates terms longer than 50 characters" do
        create(:recipe, ingredients: "chicken")
        result = search(q: "a" * 100)
        expect(result[:terms].first.length).to be <= 50
      end

      it "strips blank terms" do
        create(:recipe, ingredients: "chicken")
        result = search(q: "chicken, , ,  ")
        expect(result[:terms]).to eq([ "chicken" ])
      end
    end

    context "weighted scoring" do
      it "scores first term higher than later terms" do
        create(:recipe, ingredients: "chicken breast, garlic, lemon")
        result = search(q: "chicken, lemon")
        expect(result[:recipes].first.match_score).to eq(3)
      end

      it "returns only matching recipes" do
        create(:recipe, title: "Chicken Soup", ingredients: "chicken, water")
        create(:recipe, title: "Chocolate Cake", ingredients: "chocolate, flour")
        expect(recipe_titles(search(q: "chicken"))).to eq([ "Chicken Soup" ])
      end

      it "returns empty when no ingredients match" do
        create(:recipe, ingredients: "pasta, tomato")
        expect(search(q: "sushi")[:recipes]).to be_empty
      end
    end

    context "min_match filter" do
      it "filters recipes matching fewer than min_match terms" do
        create(:recipe, title: "Full Match", ingredients: "chicken, garlic, lemon")
        create(:recipe, title: "Partial Match", ingredients: "chicken, butter")
        expect(recipe_titles(search(q: "chicken, garlic, lemon", min_match: 3))).to eq([ "Full Match" ])
      end
    end

    context "time filters" do
      it "filters by max_cook_time" do
        create(:recipe, title: "Quick", cook_time: 15)
        create(:recipe, title: "Slow", cook_time: 120)
        expect(recipe_titles(search(max_cook_time: 30))).to eq([ "Quick" ])
      end

      it "filters by max_prep_time" do
        create(:recipe, title: "Easy", prep_time: 5)
        create(:recipe, title: "Complex", prep_time: 60)
        expect(recipe_titles(search(max_prep_time: 10))).to eq([ "Easy" ])
      end
    end

    context "sort priority" do
      it "prioritizes recipes needing fewest extra ingredients" do
        create(:recipe, title: "Almost There", ingredients: "chicken, rice")
        create(:recipe, title: "Big Shop", ingredients: "chicken, pasta, cream, garlic, wine")
        expect(recipe_titles(search(q: "chicken")).first).to eq("Almost There")
      end

      it "breaks missing_count ties with user-selected sort" do
        create(:recipe, title: "Low Rated", ingredients: "salt, pepper", ratings: 2)
        create(:recipe, title: "High Rated", ingredients: "salt, butter", ratings: 5)
        titles = recipe_titles(search(q: "salt", sort: "ratings", order: "desc"))
        expect(titles).to eq([ "High Rated", "Low Rated" ])
      end

      it "sorts by ratings descending with NULLS LAST" do
        create(:recipe, title: "Good", ingredients: "salt", ratings: 4)
        create(:recipe, title: "Best", ingredients: "salt", ratings: 5)
        create(:recipe, title: "No Rating", ingredients: "salt", ratings: nil)
        expect(recipe_titles(search(q: "salt", sort: "ratings", order: "desc"))).to eq([ "Best", "Good", "No Rating" ])
      end

      it "sorts by cook_time ascending with NULLS LAST" do
        create(:recipe, title: "Slow", ingredients: "salt", cook_time: 60)
        create(:recipe, title: "Fast", ingredients: "salt", cook_time: 10)
        create(:recipe, title: "Unknown", ingredients: "salt", cook_time: nil)
        expect(recipe_titles(search(q: "salt", sort: "cook_time", order: "asc"))).to eq([ "Fast", "Slow", "Unknown" ])
      end

      it "produces deterministic results for tied records" do
        create(:recipe, title: "A Recipe", ingredients: "salt", ratings: 5)
        create(:recipe, title: "B Recipe", ingredients: "salt", ratings: 5)
        result1 = recipe_titles(search(q: "salt", sort: "ratings", order: "desc"))
        result2 = recipe_titles(search(q: "salt", sort: "ratings", order: "desc"))
        expect(result1).to eq(result2)
      end
    end
  end
end
