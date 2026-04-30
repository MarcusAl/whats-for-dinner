require "rails_helper"

RSpec.describe "GET /api/v1/recipes", type: :request do
  def json_data
    JSON.parse(response.body)["data"]
  end

  def json_meta
    JSON.parse(response.body)["meta"]
  end

  def titles
    json_data.map { |r| r["title"] }
  end

  describe "search" do
    it "returns matching recipes with match_score and matched_terms" do
      create(:recipe, title: "Garlic Chicken", ingredients: "chicken, garlic")

      get "/api/v1/recipes", params: { q: "chicken, garlic" }

      expect(response).to have_http_status(:ok)
      expect(json_data.length).to eq(1)
      expect(json_data.first["title"]).to eq("Garlic Chicken")
      expect(json_data.first["match_score"]).to be > 0
      expect(json_data.first["matched_terms"]).to contain_exactly("chicken", "garlic")
    end

    it "returns empty data when no recipes match" do
      create(:recipe, ingredients: "pasta")

      get "/api/v1/recipes", params: { q: "sushi" }

      expect(json_data).to be_empty
    end
  end

  describe "pagination" do
    it "returns paginated results with meta" do
      create_list(:recipe, 30)

      get "/api/v1/recipes", params: { page: 1 }

      expect(json_data.length).to eq(20)
      expect(json_meta).to include("page" => 1, "pages" => 2, "count" => 30)
    end

    it "returns second page" do
      create_list(:recipe, 25)

      get "/api/v1/recipes", params: { page: 2 }

      expect(json_data.length).to eq(5)
      expect(json_meta["page"]).to eq(2)
    end
  end

  describe "filters" do
    it "filters by max_cook_time" do
      create(:recipe, title: "Quick", cook_time: 15)
      create(:recipe, title: "Slow", cook_time: 120)

      get "/api/v1/recipes", params: { max_cook_time: 30 }

      expect(titles).to eq([ "Quick" ])
    end

    it "filters by max_prep_time" do
      create(:recipe, title: "Easy", prep_time: 5)
      create(:recipe, title: "Hard", prep_time: 60)

      get "/api/v1/recipes", params: { max_prep_time: 10 }

      expect(titles).to eq([ "Easy" ])
    end
  end

  describe "sorting" do
    it "sorts by ratings descending" do
      create(:recipe, title: "Good", ratings: 3)
      create(:recipe, title: "Best", ratings: 5)

      get "/api/v1/recipes", params: { sort: "ratings", order: "desc" }

      expect(titles).to eq([ "Best", "Good" ])
    end
  end

  describe "edge cases" do
    it "returns 200 with empty query" do
      create(:recipe)

      get "/api/v1/recipes"

      expect(response).to have_http_status(:ok)
      expect(json_data.length).to eq(1)
    end

    it "handles too many terms gracefully" do
      terms = (1..20).map { |i| "term#{i}" }.join(",")

      get "/api/v1/recipes", params: { q: terms }

      expect(response).to have_http_status(:ok)
    end
  end
end
