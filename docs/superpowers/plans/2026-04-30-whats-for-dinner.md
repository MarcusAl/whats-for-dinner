# What's for Dinner — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a recipe search app where users enter ingredients and find matching recipes, with filtering and sorting.

**Architecture:** Rails 8 API monolith with React (TypeScript) SPA via Vite Ruby. Single `recipes` table with `pg_trgm` GIN-indexed ingredient search. Deployed on Render.

**Tech Stack:** Rails 8, PostgreSQL, React 18+, TypeScript, Vite Ruby, Pagy, rack-attack, RSpec, Vitest

**Spec:** `docs/superpowers/specs/2026-04-30-whats-for-dinner-design.md`

**IMPORTANT:** Do NOT read the full `recipes-en.json` file through an agent — it is ~2M tokens. All data processing must use Ruby loops/iteration. Only verify via small spot checks or automated tests.

**TESTING STRATEGY:** Run tests once at the end of each task (not after every individual step within a task). This reduces token usage. Each task ends with a single test run + commit. Do not run intermediate test verification steps within a task unless debugging a failure.

**GIT:** Do NOT include `Co-Authored-By` lines in commit messages. Repo is local only (not on GitHub yet). Commit at each task boundary.

---

## File Map

### Backend (Rails)
| File | Responsibility |
|------|---------------|
| `app/models/recipe.rb` | Recipe model, scopes for filtering |
| `app/services/recipe_search_service.rb` | Search orchestration: sanitize input, build weighted SQL query, apply filters |
| `app/controllers/api/v1/recipes_controller.rb` | Thin controller — delegates to service, paginates with Pagy |
| `app/controllers/application_controller.rb` | Base controller with Pagy include |
| `config/initializers/rack_attack.rb` | Rate limiting config |
| `config/initializers/content_security_policy.rb` | CSP headers with img-src whitelist |
| `db/migrate/TIMESTAMP_enable_pg_trgm.rb` | Enable pg_trgm extension |
| `db/migrate/TIMESTAMP_create_recipes.rb` | Create recipes table with indexes |
| `db/seeds.rb` | Parse recipes-en.json, batch insert with insert_all |
| `db/data/recipes-en.json` | Source data (copied from Downloads) |
| `config/routes.rb` | API namespace + root route |
| `spec/factories/recipes.rb` | Recipe factory |
| `spec/services/recipe_search_service_spec.rb` | Service unit tests |
| `spec/requests/api/v1/recipes_spec.rb` | Request/integration tests |

### Frontend (React + TypeScript)
| File | Responsibility |
|------|---------------|
| `app/frontend/entrypoints/application.tsx` | React mount point |
| `app/frontend/types/recipe.ts` | TypeScript interfaces |
| `app/frontend/hooks/useRecipeSearch.ts` | Fetch, loading/error/data state |
| `app/frontend/hooks/useDebounce.ts` | Debounced value hook |
| `app/frontend/utils/sanitize.ts` | Client-side input sanitization |
| `app/frontend/components/App.tsx` | Root component |
| `app/frontend/components/Header.tsx` | Chef hat logo + title |
| `app/frontend/components/HeroSection.tsx` | Instructions + SearchBar |
| `app/frontend/components/SearchBar.tsx` | Input + search + clear |
| `app/frontend/components/FilterBar.tsx` | Cook/prep time, min match, sort |
| `app/frontend/components/RecipeCard.tsx` | Single recipe card with matched term bolding |
| `app/frontend/components/RecipeCardGrid.tsx` | Grid layout for cards |
| `app/frontend/components/Pagination.tsx` | Page navigation |
| `app/frontend/components/LoadingState.tsx` | Skeleton cards |
| `app/frontend/components/EmptyState.tsx` | No results message |
| `app/frontend/components/StarRating.tsx` | Star icon display for 1-5 rating |
| `app/frontend/components/HighlightText.tsx` | Bold matched terms in text |
| `app/frontend/styles/app.css` | CSS variables + minimal styles |
| `test/hooks/useRecipeSearch.test.ts` | Hook tests |
| `test/components/RecipeCard.test.tsx` | Card rendering tests |
| `test/components/SearchBar.test.tsx` | Search input tests |
| `test/components/Pagination.test.tsx` | Pagination tests |

### Config/Deploy
| File | Responsibility |
|------|---------------|
| `render.yaml` | Render deployment config |
| `vite.config.ts` | Vite configuration for React |
| `tsconfig.json` | TypeScript config |
| `Procfile.dev` | Dev server (Rails + Vite) |

---

## Task 1: Rails Project Setup

**Files:**
- Create: New Rails app in current directory
- Modify: `Gemfile`
- Create: `Procfile.dev`

- [ ] **Step 1: Generate Rails app**

```bash
cd /Users/marcusal/Documents/Github/whats-for-dinner
rails new . --database=postgresql --skip-javascript --skip-asset-pipeline --skip-test --skip-system-test --skip-hotwire --skip-jbuilder --api --force
```

Note: `--api` gives us a lean API-mode app. We'll add Vite Ruby for the frontend separately.

- [ ] **Step 2: Add gems to Gemfile**

Add these to the `Gemfile`:

```ruby
# Pagination
gem "pagy", "~> 9.3"

# Rate limiting
gem "rack-attack"

# Vite for React frontend
gem "vite_rails"

group :development, :test do
  gem "rspec-rails"
  gem "factory_bot_rails"
end
```

- [ ] **Step 3: Bundle install**

```bash
bundle install
```

- [ ] **Step 4: Install RSpec**

```bash
bundle exec rails generate rspec:install
```

- [ ] **Step 5: Install Vite Ruby**

```bash
bundle exec vite install
```

This creates `vite.config.ts`, `app/frontend/entrypoints/application.js`, `bin/vite`, `Procfile.dev`, and `config/vite.json`.

- [ ] **Step 6: Add React + TypeScript packages**

```bash
yarn add react react-dom
yarn add -D typescript @types/react @types/react-dom @vitejs/plugin-react vitest @testing-library/react @testing-library/jest-dom jsdom
```

- [ ] **Step 7: Configure vite.config.ts**

Replace `vite.config.ts` with:

```typescript
import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import ViteRuby from "vite-plugin-ruby"

export default defineConfig({
  plugins: [react(), ViteRuby()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./test/setup.ts"],
  },
})
```

- [ ] **Step 8: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ESNext",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "jsx": "react-jsx",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["app/frontend/*"]
    }
  },
  "include": ["app/frontend/**/*", "test/**/*"]
}
```

- [ ] **Step 9: Create Vitest setup file**

Create `test/setup.ts`:

```typescript
import "@testing-library/jest-dom"
```

- [ ] **Step 10: Switch ApplicationController from API to full mode**

Since we need to serve an HTML shell for React, update `app/controllers/application_controller.rb`:

```ruby
class ApplicationController < ActionController::Base
  include Pagy::Backend
end
```

- [ ] **Step 11: Rename the entrypoint to .tsx**

```bash
mv app/frontend/entrypoints/application.js app/frontend/entrypoints/application.tsx
```

- [ ] **Step 12: Create the HTML shell layout**

Create `app/views/layouts/application.html.erb`:

```erb
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="csrf-token" content="<%= form_authenticity_token %>">
  <title>What's for Dinner?</title>
  <%= vite_client_tag %>
  <%= vite_typescript_tag "application", "data-turbo-track": "reload" %>
</head>
<body>
  <div id="root"></div>
</body>
</html>
```

- [ ] **Step 13: Create root controller and route**

Create `app/controllers/pages_controller.rb`:

```ruby
class PagesController < ApplicationController
  def index
    render layout: "application"
  end
end
```

Create `app/views/pages/index.html.erb`:

```erb
<%# React mounts into #root in the layout %>
```

Update `config/routes.rb`:

```ruby
Rails.application.routes.draw do
  root "pages#index"
end
```

- [ ] **Step 14: Create and migrate database**

```bash
bundle exec rails db:create
```

- [ ] **Step 15: Verify Rails boots**

```bash
bundle exec rails runner "puts 'Rails OK'"
```

Expected: `Rails OK`

- [ ] **Step 16: Commit**

```bash
git init
git add -A
git commit -m "feat: scaffold Rails 8 app with Vite Ruby, React, TypeScript

- API + HTML shell for React SPA
- RSpec, factory_bot, Pagy, rack-attack configured
- Vite Ruby with React plugin and Vitest
- TypeScript configured
"
```

---

## Task 2: Database — Recipe Model, Migration, and Seed

**Files:**
- Create: `db/migrate/TIMESTAMP_enable_pg_trgm.rb`
- Create: `db/migrate/TIMESTAMP_create_recipes.rb`
- Create: `app/models/recipe.rb`
- Create: `db/data/recipes-en.json` (copy from Downloads)
- Modify: `db/seeds.rb`
- Create: `spec/factories/recipes.rb`

- [ ] **Step 1: Copy the recipes JSON file**

```bash
cp /Users/marcusal/Downloads/recipes-en.json /Users/marcusal/Documents/Github/whats-for-dinner/db/data/recipes-en.json
```

Note: This file is large. Ensure `db/data/` is created first: `mkdir -p db/data`

- [ ] **Step 2: Enable pg_trgm extension**

```bash
bundle exec rails generate migration EnablePgTrgm
```

Edit the generated migration:

```ruby
class EnablePgTrgm < ActiveRecord::Migration[8.0]
  def change
    enable_extension "pg_trgm"
  end
end
```

- [ ] **Step 3: Create recipes migration**

```bash
bundle exec rails generate migration CreateRecipes
```

Edit the generated migration:

```ruby
class CreateRecipes < ActiveRecord::Migration[8.0]
  def change
    create_table :recipes do |t|
      t.string :title, null: false
      t.integer :cook_time
      t.integer :prep_time
      t.text :ingredients, array: true, default: []
      t.integer :ratings
      t.string :cuisine
      t.string :category
      t.string :author
      t.text :image_url

      t.timestamps
    end

    add_index :recipes, :cook_time
    add_index :recipes, :prep_time
    add_index :recipes, :ratings

    # GIN trigram index on ingredients for ILIKE search performance
    execute <<-SQL
      CREATE INDEX index_recipes_on_ingredients_trigram
      ON recipes
      USING gin (array_to_string(ingredients, ' ') gin_trgm_ops);
    SQL
  end
end
```

- [ ] **Step 4: Run migrations**

```bash
bundle exec rails db:migrate
```

Expected: Both migrations run successfully.

- [ ] **Step 5: Create Recipe model**

Create `app/models/recipe.rb`:

```ruby
class Recipe < ApplicationRecord
  scope :by_max_cook_time, ->(minutes) { where("cook_time <= ?", minutes) }
  scope :by_max_prep_time, ->(minutes) { where("prep_time <= ?", minutes) }
end
```

- [ ] **Step 6: Create Recipe factory**

Create `spec/factories/recipes.rb`:

```ruby
FactoryBot.define do
  factory :recipe do
    title { "Test Recipe" }
    cook_time { 30 }
    prep_time { 15 }
    ingredients { ["chicken breast", "garlic", "olive oil", "salt", "pepper"] }
    ratings { 4 }
    cuisine { "" }
    category { "Chicken" }
    author { "TestChef" }
    image_url { "https://example.com/image.jpg" }
  end
end
```

- [ ] **Step 7: Write seed file**

Edit `db/seeds.rb`:

```ruby
require "json"
require "cgi"

puts "Seeding recipes..."

file_path = Rails.root.join("db", "data", "recipes-en.json")
json_data = File.read(file_path)
recipes = JSON.parse(json_data)

batch_size = 5000
total = recipes.size
inserted = 0

recipes.each_slice(batch_size) do |batch|
  records = batch.map do |r|
    image_url = r["image"].to_s
    image_url = CGI.unescapeHTML(image_url)
    image_url = nil unless image_url.start_with?("https://")

    rating_value = r["ratings"].to_f.round
    rating_value = [[rating_value, 1].max, 5].min if r["ratings"].present?

    {
      title: r["title"].to_s.strip,
      cook_time: r["cook_time"].present? ? r["cook_time"].to_i : nil,
      prep_time: r["prep_time"].present? ? r["prep_time"].to_i : nil,
      ingredients: r["ingredients"] || [],
      ratings: r["ratings"].present? ? rating_value : nil,
      cuisine: r["cuisine"].to_s,
      category: r["category"].to_s,
      author: r["author"].to_s,
      image_url: image_url,
      created_at: Time.current,
      updated_at: Time.current
    }
  end

  Recipe.insert_all(records)
  inserted += records.size
  puts "  Inserted #{inserted}/#{total} recipes..."
end

puts "Done! #{Recipe.count} recipes seeded."
```

- [ ] **Step 8: Run seeds**

```bash
bundle exec rails db:seed
```

Expected: Recipes inserted in batches, final count printed.

- [ ] **Step 9: Verify seed data with spot checks**

```bash
bundle exec rails runner "
  puts 'Total: ' + Recipe.count.to_s
  r = Recipe.first
  puts 'First title: ' + r.title
  puts 'Ingredients count: ' + r.ingredients.size.to_s
  puts 'Image URL starts with https: ' + r.image_url.to_s.start_with?('https://').to_s
  puts 'Rating (integer): ' + r.ratings.to_s
"
```

Expected: Count > 0, title is a string, ingredients is an array, image URL starts with `https://`, rating is an integer 1-5.

- [ ] **Step 10: Commit**

```bash
git add -A
git commit -m "feat: add Recipe model, migration with pg_trgm index, and seed task

- Enable pg_trgm extension for trigram search
- recipes table with text[] ingredients, GIN trigram index
- B-tree indexes on cook_time, prep_time, ratings
- Seed parses recipes-en.json in batches with insert_all
- HTML entity decoding and https:// validation on image URLs
- Ratings rounded to integer 1-5
"
```

---

## Task 3: RecipeSearchService — TDD

**Files:**
- Create: `app/services/recipe_search_service.rb`
- Create: `spec/services/recipe_search_service_spec.rb`

- [ ] **Step 1: Write the failing spec — sanitize_query**

Create `spec/services/recipe_search_service_spec.rb`:

```ruby
require "rails_helper"

RSpec.describe RecipeSearchService do
  describe "#call" do
    context "input sanitization" do
      it "splits comma-separated query into terms" do
        create(:recipe, ingredients: ["chicken breast", "garlic"])

        result = described_class.new(q: "chicken, garlic").call()

        expect(result[:recipes].first.title).to eq("Test Recipe")
      end

      it "strips HTML tags from query terms" do
        create(:recipe, ingredients: ["chicken breast"])

        result = described_class.new(q: "<script>alert('xss')</script>chicken").call()

        expect(result[:recipes].length).to eq(1)
      end

      it "limits to 10 terms maximum" do
        create(:recipe, ingredients: ["a"])
        terms = (1..15).map { |i| "term#{i}" }.join(", ")

        result = described_class.new(q: terms).call()

        expect(result[:terms].length).to be <= 10
      end

      it "truncates terms longer than 50 characters" do
        create(:recipe, ingredients: ["chicken"])
        long_term = "a" * 100

        result = described_class.new(q: long_term).call()

        expect(result[:terms].first.length).to be <= 50
      end

      it "strips blank terms" do
        create(:recipe, ingredients: ["chicken"])

        result = described_class.new(q: "chicken, , ,  ").call()

        expect(result[:terms]).to eq(["chicken"])
      end
    end
  end
end
```

- [ ] **Step 2: Write the service — sanitization and basic search**

Create `app/services/recipe_search_service.rb`:

```ruby
class RecipeSearchService
  MAX_TERMS = 10
  MAX_TERM_LENGTH = 50

  def initialize(params = {})
    @raw_query = params[:q].to_s
    @max_cook_time = params[:max_cook_time]
    @max_prep_time = params[:max_prep_time]
    @min_match = params[:min_match]
    @sort = params[:sort] || "relevance"
    @order = params[:order] || "desc"
  end

  def call
    terms = sanitize_query(@raw_query)
    recipes = build_query(terms)

    { recipes: recipes, terms: terms }
  end

  private

  def sanitize_query(raw)
    terms = raw.split(",").map do |term|
      sanitized = ActionController::Base.helpers.sanitize(term, tags: [])
      sanitized.strip.truncate(MAX_TERM_LENGTH, omission: "")
    end

    terms.reject(&:blank?).first(MAX_TERMS)
  end

  def build_query(terms)
    scope = Recipe.all

    if terms.any?
      conditions = terms.map.with_index do |term, index|
        weight = terms.length - index
        sanitized = ActiveRecord::Base.sanitize_sql_like(term)
        "(CASE WHEN array_to_string(ingredients, ' ') ILIKE '%#{sanitized}%' THEN #{weight} ELSE 0 END)"
      end

      score_sql = conditions.join(" + ")
      scope = scope.select("recipes.*, (#{score_sql}) AS match_score")
      scope = scope.where("(#{score_sql}) > 0")

      if @min_match.present?
        min = @min_match.to_i
        matching_count = terms.map.with_index do |term, _index|
          sanitized = ActiveRecord::Base.sanitize_sql_like(term)
          "(CASE WHEN array_to_string(ingredients, ' ') ILIKE '%#{sanitized}%' THEN 1 ELSE 0 END)"
        end.join(" + ")
        scope = scope.where("(#{matching_count}) >= ?", min)
      end
    else
      scope = scope.select("recipes.*, 0 AS match_score")
    end

    scope = scope.where("cook_time <= ?", @max_cook_time.to_i) if @max_cook_time.present?
    scope = scope.where("prep_time <= ?", @max_prep_time.to_i) if @max_prep_time.present?

    scope = apply_sort(scope, terms)
    scope
  end

  def apply_sort(scope, terms)
    direction = @order == "asc" ? "ASC" : "DESC"

    case @sort
    when "ratings"
      scope.order(Arel.sql("ratings #{direction} NULLS LAST"))
    when "cook_time"
      scope.order(Arel.sql("cook_time #{direction} NULLS LAST"))
    when "prep_time"
      scope.order(Arel.sql("prep_time #{direction} NULLS LAST"))
    else
      if terms.any?
        scope.order(Arel.sql("match_score DESC"))
      else
        scope.order(created_at: :desc)
      end
    end
  end
end
```

- [ ] **Step 3: Add weighted scoring and filter tests**

Add to `spec/services/recipe_search_service_spec.rb`:

```ruby
    context "weighted scoring" do
      it "scores first term higher than later terms" do
        recipe = create(:recipe, ingredients: ["chicken breast", "garlic", "lemon"])

        result = described_class.new(q: "chicken, lemon").call()

        expect(result[:recipes].first.match_score).to eq(3) # chicken=2, lemon=1
      end

      it "returns only matching recipes" do
        create(:recipe, title: "Chicken Soup", ingredients: ["chicken", "water"])
        create(:recipe, title: "Chocolate Cake", ingredients: ["chocolate", "flour"])

        result = described_class.new(q: "chicken").call()

        expect(result[:recipes].map(&:title)).to eq(["Chicken Soup"])
      end

      it "returns empty when no ingredients match" do
        create(:recipe, ingredients: ["pasta", "tomato"])

        result = described_class.new(q: "sushi").call()

        expect(result[:recipes]).to be_empty
      end
    end

    context "min_match filter" do
      it "filters recipes matching fewer than min_match terms" do
        create(:recipe, title: "Full Match", ingredients: ["chicken", "garlic", "lemon"])
        create(:recipe, title: "Partial Match", ingredients: ["chicken", "butter"])

        result = described_class.new(q: "chicken, garlic, lemon", min_match: 3).call()

        expect(result[:recipes].map(&:title)).to eq(["Full Match"])
      end
    end

    context "time filters" do
      it "filters by max_cook_time" do
        create(:recipe, title: "Quick", cook_time: 15)
        create(:recipe, title: "Slow", cook_time: 120)

        result = described_class.new(max_cook_time: 30).call()

        expect(result[:recipes].map(&:title)).to eq(["Quick"])
      end

      it "filters by max_prep_time" do
        create(:recipe, title: "Easy", prep_time: 5)
        create(:recipe, title: "Complex", prep_time: 60)

        result = described_class.new(max_prep_time: 10).call()

        expect(result[:recipes].map(&:title)).to eq(["Easy"])
      end
    end

    context "sorting" do
      it "sorts by ratings descending with NULLS LAST" do
        create(:recipe, title: "Good", ratings: 4)
        create(:recipe, title: "Best", ratings: 5)
        create(:recipe, title: "No Rating", ratings: nil)

        result = described_class.new(sort: "ratings", order: "desc").call()

        expect(result[:recipes].map(&:title)).to eq(["Best", "Good", "No Rating"])
      end

      it "sorts by cook_time ascending with NULLS LAST" do
        create(:recipe, title: "Slow", cook_time: 60)
        create(:recipe, title: "Fast", cook_time: 10)
        create(:recipe, title: "Unknown", cook_time: nil)

        result = described_class.new(sort: "cook_time", order: "asc").call()

        expect(result[:recipes].map(&:title)).to eq(["Fast", "Slow", "Unknown"])
      end
    end
```

- [ ] **Step 4: Run all service tests**

```bash
bundle exec rspec spec/services/recipe_search_service_spec.rb
```

Expected: All tests PASS.

- [ ] **Step 5: Commit**

```bash
git add app/services/recipe_search_service.rb spec/services/recipe_search_service_spec.rb
git commit -m "feat: add RecipeSearchService with weighted scoring, filters, sanitization

- Comma-separated ingredient search with position-weighted scoring
- Input sanitization: HTML stripping, max 10 terms, 50 char limit
- Filters: max_cook_time, max_prep_time, min_match
- Sorting: relevance, ratings, cook_time, prep_time with NULLS LAST
- Full TDD with RSpec
"
```

---

## Task 4: API Controller + Request Specs — TDD

**Files:**
- Create: `app/controllers/api/v1/recipes_controller.rb`
- Modify: `config/routes.rb`
- Create: `spec/requests/api/v1/recipes_spec.rb`

- [ ] **Step 1: Write the failing request spec**

Create `spec/requests/api/v1/recipes_spec.rb`:

```ruby
require "rails_helper"

RSpec.describe "GET /api/v1/recipes", type: :request do
  describe "search" do
    it "returns matching recipes with match_score and matched_terms" do
      create(:recipe, title: "Garlic Chicken", ingredients: ["chicken", "garlic"])

      get "/api/v1/recipes", params: { q: "chicken, garlic" }

      expect(response).to have_http_status(:ok)
      body = JSON.parse(response.body)
      expect(body["data"].length).to eq(1)
      expect(body["data"].first["title"]).to eq("Garlic Chicken")
      expect(body["data"].first["match_score"]).to be > 0
      expect(body["data"].first["matched_terms"]).to contain_exactly("chicken", "garlic")
    end

    it "returns empty data when no recipes match" do
      create(:recipe, ingredients: ["pasta"])

      get "/api/v1/recipes", params: { q: "sushi" }

      body = JSON.parse(response.body)
      expect(body["data"]).to be_empty
    end
  end

  describe "pagination" do
    it "returns paginated results with meta" do
      create_list(:recipe, 30)

      get "/api/v1/recipes", params: { page: 1 }

      body = JSON.parse(response.body)
      expect(body["data"].length).to eq(20)
      expect(body["meta"]).to include("page" => 1, "pages" => 2, "count" => 30)
    end

    it "returns second page" do
      create_list(:recipe, 25)

      get "/api/v1/recipes", params: { page: 2 }

      body = JSON.parse(response.body)
      expect(body["data"].length).to eq(5)
      expect(body["meta"]["page"]).to eq(2)
    end
  end

  describe "filters" do
    it "filters by max_cook_time" do
      create(:recipe, title: "Quick", cook_time: 15)
      create(:recipe, title: "Slow", cook_time: 120)

      get "/api/v1/recipes", params: { max_cook_time: 30 }

      body = JSON.parse(response.body)
      expect(body["data"].map { |r| r["title"] }).to eq(["Quick"])
    end

    it "filters by max_prep_time" do
      create(:recipe, title: "Easy", prep_time: 5)
      create(:recipe, title: "Hard", prep_time: 60)

      get "/api/v1/recipes", params: { max_prep_time: 10 }

      body = JSON.parse(response.body)
      expect(body["data"].map { |r| r["title"] }).to eq(["Easy"])
    end
  end

  describe "sorting" do
    it "sorts by ratings descending" do
      create(:recipe, title: "Good", ratings: 3)
      create(:recipe, title: "Best", ratings: 5)

      get "/api/v1/recipes", params: { sort: "ratings", order: "desc" }

      body = JSON.parse(response.body)
      expect(body["data"].map { |r| r["title"] }).to eq(["Best", "Good"])
    end
  end

  describe "edge cases" do
    it "returns 200 with empty query" do
      create(:recipe)

      get "/api/v1/recipes"

      expect(response).to have_http_status(:ok)
      body = JSON.parse(response.body)
      expect(body["data"].length).to eq(1)
    end

    it "handles too many terms gracefully" do
      terms = (1..20).map { |i| "term#{i}" }.join(",")

      get "/api/v1/recipes", params: { q: terms }

      expect(response).to have_http_status(:ok)
    end
  end
end
```

- [ ] **Step 2: Add routes**

Update `config/routes.rb`:

```ruby
Rails.application.routes.draw do
  namespace :api do
    namespace :v1 do
      resources :recipes, only: [:index]
    end
  end

  root "pages#index"

  # Catch-all for client-side routing (must be last)
  get "*path", to: "pages#index", constraints: ->(req) { !req.path.start_with?("/api") }
end
```

- [ ] **Step 3: Create the controller**

Create directory and file:

```bash
mkdir -p app/controllers/api/v1
```

Create `app/controllers/api/v1/recipes_controller.rb`:

```ruby
module Api
  module V1
    class RecipesController < ApplicationController
      def index
        service = RecipeSearchService.new(search_params)
        result = service.call()

        pagy, recipes = pagy_array(
          result[:recipes].to_a,
          items: 20,
          page: params[:page] || 1
        )

        render json: {
          data: recipes.map { |r| serialize_recipe(r, result[:terms]) },
          meta: {
            page: pagy.page,
            pages: pagy.pages,
            count: pagy.count
          }
        }
      end

      private

      def search_params
        params.permit(:q, :max_cook_time, :max_prep_time, :min_match, :sort, :order, :page)
              .to_h
              .symbolize_keys
      end

      def serialize_recipe(recipe, terms)
        matched = terms.select do |term|
          recipe.ingredients.any? { |ing| ing.downcase.include?(term.downcase) }
        end

        {
          id: recipe.id,
          title: recipe.title,
          cook_time: recipe.cook_time,
          prep_time: recipe.prep_time,
          ingredients: recipe.ingredients,
          ratings: recipe.ratings,
          cuisine: recipe.cuisine,
          category: recipe.category,
          author: recipe.author,
          image_url: recipe.image_url,
          match_score: recipe.respond_to?(:match_score) ? recipe.match_score : 0,
          matched_terms: matched
        }
      end
    end
  end
end
```

- [ ] **Step 4: Add pagy_array support**

Add to `config/initializers/pagy.rb` (create it):

```ruby
require "pagy/extras/array"
```

Note: We use `pagy_array` because the service returns an AR relation that we convert to array for serialization. An alternative is to paginate the relation directly — but since we add `match_score` via `select`, `pagy_array` is simpler and avoids double-query issues.

- [ ] **Step 5: Run request specs**

```bash
bundle exec rspec spec/requests/api/v1/recipes_spec.rb
```

Expected: All tests PASS.

- [ ] **Step 6: Commit**

```bash
git add app/controllers/api/ config/routes.rb config/initializers/pagy.rb spec/requests/
git commit -m "feat: add /api/v1/recipes endpoint with pagination, filters, sorting

- Thin controller delegates to RecipeSearchService
- Pagy pagination with { data, meta } response shape
- matched_terms computed per recipe for frontend bolding
- Strong params: only permit known query parameters
- Request specs cover search, pagination, filters, sorting, edge cases
"
```

---

## Task 5: Security — rack-attack + CSP

**Files:**
- Create: `config/initializers/rack_attack.rb`
- Modify: `config/initializers/content_security_policy.rb`

- [ ] **Step 1: Configure rack-attack**

Create `config/initializers/rack_attack.rb`:

```ruby
class Rack::Attack
  throttle("api/ip", limit: 60, period: 1.minute) do |req|
    req.ip if req.path.start_with?("/api")
  end

  self.throttled_responder = lambda do |_req|
    [429, { "Content-Type" => "application/json" }, [{ error: "Rate limit exceeded. Try again later." }.to_json]]
  end
end
```

- [ ] **Step 2: Configure Content Security Policy**

Create or update `config/initializers/content_security_policy.rb`:

```ruby
Rails.application.configure do
  config.content_security_policy do |policy|
    policy.default_src :self
    policy.script_src :self
    policy.style_src :self, :unsafe_inline
    policy.img_src :self, "https://imagesvc.meredithcorp.io", "https://images.media-allrecipes.com", "https://static.onecms.io"
    policy.connect_src :self

    if Rails.env.development?
      policy.script_src :self, :unsafe_inline # Vite HMR
      policy.connect_src :self, "ws://localhost:*", "http://localhost:*" # Vite dev server
    end
  end

  config.content_security_policy_nonce_generator = ->(request) { request.session.id.to_s }
  config.content_security_policy_nonce_directives = %w[script-src]
end
```

- [ ] **Step 3: Add rack-attack middleware**

Ensure `config/application.rb` includes (this is typically automatic with the gem, but verify):

```ruby
# In config/application.rb, rack-attack is auto-loaded by the gem
# No manual config needed if using Rails autoloading
```

- [ ] **Step 4: Verify rack-attack loads**

```bash
bundle exec rails runner "puts Rack::Attack.throttles.keys"
```

Expected: `api/ip`

- [ ] **Step 5: Commit**

```bash
git add config/initializers/rack_attack.rb config/initializers/content_security_policy.rb
git commit -m "feat: add rack-attack rate limiting and CSP headers

- 60 req/min per IP on /api endpoints
- CSP img-src whitelisted to allrecipes image CDN domains
- Dev mode allows Vite HMR websocket connections
"
```

---

## Task 6: React Foundation — Types, Hooks, Utils

**Files:**
- Create: `app/frontend/types/recipe.ts`
- Create: `app/frontend/utils/sanitize.ts`
- Create: `app/frontend/hooks/useDebounce.ts`
- Create: `app/frontend/hooks/useRecipeSearch.ts`
- Create: `test/hooks/useRecipeSearch.test.ts`
- Create: `test/setup.ts` (already created in Task 1)

- [ ] **Step 1: Create TypeScript types**

Create `app/frontend/types/recipe.ts`:

```typescript
export interface Recipe {
  id: number
  title: string
  cook_time: number | null
  prep_time: number | null
  ingredients: string[]
  ratings: number | null
  cuisine: string
  category: string
  author: string
  image_url: string | null
  match_score: number
  matched_terms: string[]
}

export interface SearchMeta {
  page: number
  pages: number
  count: number
}

export interface SearchResponse {
  data: Recipe[]
  meta: SearchMeta
}

export interface SearchParams {
  q: string
  max_cook_time?: number
  max_prep_time?: number
  min_match?: number
  sort?: string
  order?: string
  page?: number
}
```

- [ ] **Step 2: Create sanitize utility**

Create `app/frontend/utils/sanitize.ts`:

```typescript
export function sanitizeInput(value: string): string {
  const div = document.createElement("div")
  div.textContent = value
  return div.innerHTML
}

export function buildSearchUrl(params: Record<string, string | number | undefined>): string {
  const url = new URL("/api/v1/recipes", window.location.origin)

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      url.searchParams.set(key, String(value))
    }
  })

  return url.toString()
}
```

- [ ] **Step 3: Create useDebounce hook**

Create `app/frontend/hooks/useDebounce.ts`:

```typescript
import { useState, useEffect } from "react"

export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])

  return debouncedValue
}
```

- [ ] **Step 4: Write failing test for useRecipeSearch**

Create `test/hooks/useRecipeSearch.test.ts`:

```typescript
import { describe, it, expect, vi, beforeEach } from "vitest"
import { renderHook, act, waitFor } from "@testing-library/react"
import { useRecipeSearch } from "../../app/frontend/hooks/useRecipeSearch"

const mockRecipe = {
  id: 1,
  title: "Test Recipe",
  cook_time: 30,
  prep_time: 15,
  ingredients: ["chicken", "garlic"],
  ratings: 4,
  cuisine: "",
  category: "Chicken",
  author: "Chef",
  image_url: "https://example.com/img.jpg",
  match_score: 3,
  matched_terms: ["chicken"],
}

describe("useRecipeSearch", () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it("starts with empty state", () => {
    const { result } = renderHook(() => useRecipeSearch())

    expect(result.current.recipes).toEqual([])
    expect(result.current.loading).toBe(false)
    expect(result.current.error).toBeNull()
  })

  it("sets loading to true during fetch", async () => {
    vi.spyOn(global, "fetch").mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve({
        ok: true,
        json: () => Promise.resolve({ data: [], meta: { page: 1, pages: 0, count: 0 } }),
      } as Response), 100))
    )

    const { result } = renderHook(() => useRecipeSearch())

    act(() => {
      result.current.search({ q: "chicken" })
    })

    expect(result.current.loading).toBe(true)
  })

  it("fetches recipes and updates state", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({
        data: [mockRecipe],
        meta: { page: 1, pages: 1, count: 1 },
      }),
    } as Response)

    const { result } = renderHook(() => useRecipeSearch())

    act(() => {
      result.current.search({ q: "chicken" })
    })

    await waitFor(() => {
      expect(result.current.recipes).toHaveLength(1)
      expect(result.current.recipes[0].title).toBe("Test Recipe")
      expect(result.current.loading).toBe(false)
    })
  })

  it("sets error on fetch failure", async () => {
    vi.spyOn(global, "fetch").mockRejectedValue(new Error("Network error"))

    const { result } = renderHook(() => useRecipeSearch())

    act(() => {
      result.current.search({ q: "chicken" })
    })

    await waitFor(() => {
      expect(result.current.error).toBe("Network error")
      expect(result.current.loading).toBe(false)
    })
  })
})
```

- [ ] **Step 5: Create useRecipeSearch hook**

Create `app/frontend/hooks/useRecipeSearch.ts`:

```typescript
import { useState, useCallback } from "react"
import type { Recipe, SearchMeta, SearchParams } from "../types/recipe"
import { buildSearchUrl } from "../utils/sanitize"

interface UseRecipeSearchReturn {
  recipes: Recipe[]
  meta: SearchMeta | null
  loading: boolean
  error: string | null
  search: (params: SearchParams) => void
  clear: () => void
}

export function useRecipeSearch(): UseRecipeSearchReturn {
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [meta, setMeta] = useState<SearchMeta | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const search = useCallback((params: SearchParams) => {
    setLoading(true)
    setError(null)

    const url = buildSearchUrl(params as Record<string, string | number | undefined>)

    fetch(url, {
      headers: {
        Accept: "application/json",
        "X-CSRF-Token": document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content || "",
      },
    })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        return response.json()
      })
      .then(({ data, meta }) => {
        setRecipes(data)
        setMeta(meta)
        setLoading(false)
      })
      .catch((err) => {
        setError(err.message)
        setLoading(false)
      })
  }, [])

  const clear = useCallback(() => {
    setRecipes([])
    setMeta(null)
    setError(null)
  }, [])

  return { recipes, meta, loading, error, search, clear }
}
```

- [ ] **Step 6: Run hook tests**

```bash
yarn vitest run test/hooks/useRecipeSearch.test.ts
```

Expected: All 4 tests PASS.

- [ ] **Step 7: Commit**

```bash
git add app/frontend/types/ app/frontend/utils/ app/frontend/hooks/ test/
git commit -m "feat: add React types, hooks (useRecipeSearch, useDebounce), and sanitize utils

- TypeScript interfaces for Recipe, SearchParams, SearchResponse
- useRecipeSearch hook with fetch, loading/error state, clear
- useDebounce hook for filter changes
- Client-side input sanitization
- Vitest tests for useRecipeSearch
"
```

---

## Task 7: React Components — UI

**Files:**
- Create: `app/frontend/styles/app.css`
- Create: `app/frontend/components/HighlightText.tsx`
- Create: `app/frontend/components/StarRating.tsx`
- Create: `app/frontend/components/Header.tsx`
- Create: `app/frontend/components/SearchBar.tsx`
- Create: `app/frontend/components/FilterBar.tsx`
- Create: `app/frontend/components/RecipeCard.tsx`
- Create: `app/frontend/components/RecipeCardGrid.tsx`
- Create: `app/frontend/components/Pagination.tsx`
- Create: `app/frontend/components/LoadingState.tsx`
- Create: `app/frontend/components/EmptyState.tsx`
- Create: `app/frontend/components/HeroSection.tsx`
- Create: `app/frontend/components/App.tsx`
- Modify: `app/frontend/entrypoints/application.tsx`

- [ ] **Step 1: Create CSS variables and base styles**

Create `app/frontend/styles/app.css`:

```css
:root {
  --color-primary: #e85d2c;
  --color-primary-light: #fdf0ec;
  --color-text: #1a1a1a;
  --color-text-light: #666;
  --color-border: #e0e0e0;
  --color-bg: #fafafa;
  --color-white: #ffffff;
  --color-star: #f5a623;
  --color-match: #e85d2c;
  --radius: 8px;
  --shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

*,
*::before,
*::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  color: var(--color-text);
  background: var(--color-bg);
  line-height: 1.5;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 1rem;
}
```

- [ ] **Step 2: Create HighlightText component**

Create `app/frontend/components/HighlightText.tsx`:

```tsx
interface HighlightTextProps {
  text: string
  terms: string[]
}

export function HighlightText({ text, terms }: HighlightTextProps) {
  if (terms.length === 0) return <>{text}</>

  const escaped = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
  const pattern = new RegExp(`(${escaped.join("|")})`, "gi")
  const parts = text.split(pattern)

  return (
    <>
      {parts.map((part, i) =>
        terms.some((t) => t.toLowerCase() === part.toLowerCase()) ? (
          <strong key={i} style={{ color: "var(--color-match)" }}>
            {part}
          </strong>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  )
}
```

- [ ] **Step 3: Create StarRating component**

Create `app/frontend/components/StarRating.tsx`:

```tsx
interface StarRatingProps {
  rating: number | null
}

export function StarRating({ rating }: StarRatingProps) {
  if (rating === null) return <span aria-label="No rating">—</span>

  const stars = Math.min(Math.max(rating, 0), 5)

  return (
    <span aria-label={`${stars} out of 5 stars`} role="img">
      {Array.from({ length: 5 }, (_, i) => (
        <span
          key={i}
          style={{ color: i < stars ? "var(--color-star)" : "var(--color-border)" }}
        >
          ★
        </span>
      ))}
    </span>
  )
}
```

- [ ] **Step 4: Create Header component**

Create `app/frontend/components/Header.tsx`:

```tsx
export function Header() {
  return (
    <header
      style={{
        background: "var(--color-white)",
        borderBottom: "1px solid var(--color-border)",
        padding: "1rem 0",
      }}
    >
      <div className="container" style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
        <span style={{ fontSize: "2rem" }} role="img" aria-label="Chef hat">
          👨‍🍳
        </span>
        <h1 style={{ fontSize: "1.5rem", fontWeight: 700 }}>What's for Dinner?</h1>
      </div>
    </header>
  )
}
```

- [ ] **Step 5: Create SearchBar component**

Create `app/frontend/components/SearchBar.tsx`:

```tsx
import { useState, type FormEvent } from "react"

interface SearchBarProps {
  onSearch: (query: string) => void
  onClear: () => void
}

export function SearchBar({ onSearch, onClear }: SearchBarProps) {
  const [query, setQuery] = useState("")

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    onSearch(query)
  }

  const handleClear = () => {
    setQuery("")
    onClear()
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", gap: "0.5rem", width: "100%" }}>
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="e.g. chicken, garlic, lemon"
        aria-label="Search ingredients (comma-separated)"
        style={{
          flex: 1,
          padding: "0.75rem 1rem",
          border: "2px solid var(--color-border)",
          borderRadius: "var(--radius)",
          fontSize: "1rem",
          outline: "none",
        }}
      />
      <button
        type="submit"
        style={{
          padding: "0.75rem 1.5rem",
          background: "var(--color-primary)",
          color: "white",
          border: "none",
          borderRadius: "var(--radius)",
          fontSize: "1rem",
          cursor: "pointer",
        }}
      >
        Search
      </button>
      {query && (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Clear search"
          style={{
            padding: "0.75rem 1rem",
            background: "transparent",
            border: "2px solid var(--color-border)",
            borderRadius: "var(--radius)",
            cursor: "pointer",
          }}
        >
          Clear
        </button>
      )}
    </form>
  )
}
```

- [ ] **Step 6: Create FilterBar component**

Create `app/frontend/components/FilterBar.tsx`:

```tsx
interface FilterBarProps {
  maxCookTime: string
  maxPrepTime: string
  minMatch: string
  sort: string
  order: string
  onFilterChange: (key: string, value: string) => void
}

const timeOptions = [
  { label: "Any", value: "" },
  { label: "15 min", value: "15" },
  { label: "30 min", value: "30" },
  { label: "45 min", value: "45" },
  { label: "60 min", value: "60" },
  { label: "90 min", value: "90" },
]

const selectStyle = {
  padding: "0.5rem",
  border: "1px solid var(--color-border)",
  borderRadius: "var(--radius)",
  fontSize: "0.875rem",
  background: "var(--color-white)",
}

const labelStyle = {
  fontSize: "0.75rem",
  color: "var(--color-text-light)",
  marginBottom: "0.25rem",
}

export function FilterBar({ maxCookTime, maxPrepTime, minMatch, sort, order, onFilterChange }: FilterBarProps) {
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: "1rem",
        padding: "1rem",
        background: "var(--color-white)",
        borderRadius: "var(--radius)",
        border: "1px solid var(--color-border)",
      }}
    >
      <div>
        <div style={labelStyle}>Max Cook Time</div>
        <select
          value={maxCookTime}
          onChange={(e) => onFilterChange("max_cook_time", e.target.value)}
          aria-label="Maximum cook time"
          style={selectStyle}
        >
          {timeOptions.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      <div>
        <div style={labelStyle}>Max Prep Time</div>
        <select
          value={maxPrepTime}
          onChange={(e) => onFilterChange("max_prep_time", e.target.value)}
          aria-label="Maximum prep time"
          style={selectStyle}
        >
          {timeOptions.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      <div>
        <div style={labelStyle}>Min Matches</div>
        <select
          value={minMatch}
          onChange={(e) => onFilterChange("min_match", e.target.value)}
          aria-label="Minimum ingredient matches"
          style={selectStyle}
        >
          <option value="">Any</option>
          {[1, 2, 3, 4, 5].map((n) => (
            <option key={n} value={n}>{n}+</option>
          ))}
        </select>
      </div>

      <div>
        <div style={labelStyle}>Sort By</div>
        <select
          value={sort}
          onChange={(e) => onFilterChange("sort", e.target.value)}
          aria-label="Sort results by"
          style={selectStyle}
        >
          <option value="relevance">Relevance</option>
          <option value="ratings">Rating</option>
          <option value="cook_time">Cook Time</option>
          <option value="prep_time">Prep Time</option>
        </select>
      </div>

      <div>
        <div style={labelStyle}>Order</div>
        <select
          value={order}
          onChange={(e) => onFilterChange("order", e.target.value)}
          aria-label="Sort order"
          style={selectStyle}
        >
          <option value="desc">High to Low</option>
          <option value="asc">Low to High</option>
        </select>
      </div>
    </div>
  )
}
```

- [ ] **Step 7: Create RecipeCard component**

Create `app/frontend/components/RecipeCard.tsx`:

```tsx
import type { Recipe } from "../types/recipe"
import { HighlightText } from "./HighlightText"
import { StarRating } from "./StarRating"

interface RecipeCardProps {
  recipe: Recipe
  matchedTerms: string[]
}

export function RecipeCard({ recipe, matchedTerms }: RecipeCardProps) {
  const allRecipesUrl = `https://www.allrecipes.com/search?q=${encodeURIComponent(recipe.title)}`

  return (
    <article
      style={{
        background: "var(--color-white)",
        borderRadius: "var(--radius)",
        boxShadow: "var(--shadow)",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {recipe.image_url && (
        <img
          src={recipe.image_url}
          alt={recipe.title}
          loading="lazy"
          style={{ width: "100%", height: "200px", objectFit: "cover" }}
        />
      )}

      <div style={{ padding: "1rem", flex: 1, display: "flex", flexDirection: "column", gap: "0.5rem" }}>
        <h3 style={{ fontSize: "1.1rem", fontWeight: 600 }}>
          <HighlightText text={recipe.title} terms={matchedTerms} />
        </h3>

        <StarRating rating={recipe.ratings} />

        <div style={{ display: "flex", gap: "1rem", fontSize: "0.875rem", color: "var(--color-text-light)" }}>
          {recipe.cook_time !== null && <span>Cook: {recipe.cook_time} min</span>}
          {recipe.prep_time !== null && <span>Prep: {recipe.prep_time} min</span>}
        </div>

        {recipe.category && (
          <span
            style={{
              display: "inline-block",
              padding: "0.2rem 0.5rem",
              background: "var(--color-primary-light)",
              borderRadius: "4px",
              fontSize: "0.75rem",
              color: "var(--color-primary)",
              alignSelf: "flex-start",
            }}
          >
            {recipe.category}
          </span>
        )}

        <div style={{ fontSize: "0.85rem" }}>
          <strong>Ingredients:</strong>{" "}
          <HighlightText text={recipe.ingredients.join(", ")} terms={matchedTerms} />
        </div>

        <a
          href={allRecipesUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            marginTop: "auto",
            padding: "0.5rem",
            textAlign: "center",
            color: "var(--color-primary)",
            border: "1px solid var(--color-primary)",
            borderRadius: "var(--radius)",
            textDecoration: "none",
            fontSize: "0.875rem",
          }}
        >
          View on AllRecipes
        </a>
      </div>
    </article>
  )
}
```

- [ ] **Step 8: Create RecipeCardGrid, Pagination, LoadingState, EmptyState**

Create `app/frontend/components/RecipeCardGrid.tsx`:

```tsx
import type { Recipe } from "../types/recipe"
import { RecipeCard } from "./RecipeCard"

interface RecipeCardGridProps {
  recipes: Recipe[]
  matchedTerms: string[]
}

export function RecipeCardGrid({ recipes, matchedTerms }: RecipeCardGridProps) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
        gap: "1.5rem",
      }}
    >
      {recipes.map((recipe) => (
        <RecipeCard key={recipe.id} recipe={recipe} matchedTerms={matchedTerms} />
      ))}
    </div>
  )
}
```

Create `app/frontend/components/Pagination.tsx`:

```tsx
interface PaginationProps {
  page: number
  pages: number
  count: number
  onPageChange: (page: number) => void
}

const buttonStyle = (active: boolean, disabled: boolean) => ({
  padding: "0.5rem 0.75rem",
  border: "1px solid var(--color-border)",
  borderRadius: "var(--radius)",
  background: active ? "var(--color-primary)" : "var(--color-white)",
  color: active ? "white" : disabled ? "var(--color-border)" : "var(--color-text)",
  cursor: disabled ? "default" : "pointer",
  fontSize: "0.875rem",
})

export function Pagination({ page, pages, count, onPageChange }: PaginationProps) {
  if (pages <= 1) return null

  const maxVisible = 5
  let start = Math.max(1, page - Math.floor(maxVisible / 2))
  const end = Math.min(pages, start + maxVisible - 1)
  start = Math.max(1, end - maxVisible + 1)

  const pageNumbers = Array.from({ length: end - start + 1 }, (_, i) => start + i)

  return (
    <nav aria-label="Pagination" style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "0.5rem", padding: "1.5rem 0" }}>
      <span style={{ fontSize: "0.875rem", color: "var(--color-text-light)", marginRight: "1rem" }}>
        {count} results
      </span>
      <button
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        aria-label="Previous page"
        style={buttonStyle(false, page <= 1)}
      >
        Prev
      </button>
      {pageNumbers.map((p) => (
        <button
          key={p}
          onClick={() => onPageChange(p)}
          aria-label={`Page ${p}`}
          aria-current={p === page ? "page" : undefined}
          style={buttonStyle(p === page, false)}
        >
          {p}
        </button>
      ))}
      <button
        onClick={() => onPageChange(page + 1)}
        disabled={page >= pages}
        aria-label="Next page"
        style={buttonStyle(false, page >= pages)}
      >
        Next
      </button>
    </nav>
  )
}
```

Create `app/frontend/components/LoadingState.tsx`:

```tsx
export function LoadingState() {
  const skeletonStyle = {
    background: "linear-gradient(90deg, var(--color-border) 25%, #f0f0f0 50%, var(--color-border) 75%)",
    backgroundSize: "200% 100%",
    animation: "shimmer 1.5s infinite",
    borderRadius: "var(--radius)",
  }

  return (
    <>
      <style>{`@keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }`}</style>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1.5rem" }}>
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} style={{ background: "var(--color-white)", borderRadius: "var(--radius)", boxShadow: "var(--shadow)", overflow: "hidden" }}>
            <div style={{ ...skeletonStyle, height: "200px" }} />
            <div style={{ padding: "1rem", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              <div style={{ ...skeletonStyle, height: "1.5rem", width: "80%" }} />
              <div style={{ ...skeletonStyle, height: "1rem", width: "40%" }} />
              <div style={{ ...skeletonStyle, height: "1rem", width: "60%" }} />
            </div>
          </div>
        ))}
      </div>
    </>
  )
}
```

Create `app/frontend/components/EmptyState.tsx`:

```tsx
interface EmptyStateProps {
  hasSearched: boolean
}

export function EmptyState({ hasSearched }: EmptyStateProps) {
  if (!hasSearched) return null

  return (
    <div style={{ textAlign: "center", padding: "3rem 1rem" }}>
      <p style={{ fontSize: "1.25rem", marginBottom: "0.5rem" }}>No recipes found</p>
      <p style={{ color: "var(--color-text-light)" }}>
        Try adjusting your ingredients or filters
      </p>
    </div>
  )
}
```

- [ ] **Step 9: Create HeroSection**

Create `app/frontend/components/HeroSection.tsx`:

```tsx
import { SearchBar } from "./SearchBar"

interface HeroSectionProps {
  onSearch: (query: string) => void
  onClear: () => void
}

export function HeroSection({ onSearch, onClear }: HeroSectionProps) {
  return (
    <section
      style={{
        padding: "2rem 0",
        textAlign: "center",
      }}
    >
      <p style={{ color: "var(--color-text-light)", marginBottom: "1rem", maxWidth: "600px", margin: "0 auto 1rem" }}>
        Enter the ingredients you have, separated by commas. Items listed first are given higher priority in results.
      </p>
      <div style={{ maxWidth: "700px", margin: "0 auto" }}>
        <SearchBar onSearch={onSearch} onClear={onClear} />
      </div>
    </section>
  )
}
```

- [ ] **Step 10: Create App component**

Create `app/frontend/components/App.tsx`:

```tsx
import { useState, useCallback } from "react"
import { Header } from "./Header"
import { HeroSection } from "./HeroSection"
import { FilterBar } from "./FilterBar"
import { RecipeCardGrid } from "./RecipeCardGrid"
import { Pagination } from "./Pagination"
import { LoadingState } from "./LoadingState"
import { EmptyState } from "./EmptyState"
import { useRecipeSearch } from "../hooks/useRecipeSearch"
import { useDebounce } from "../hooks/useDebounce"
import { sanitizeInput } from "../utils/sanitize"
import type { SearchParams } from "../types/recipe"

export function App() {
  const { recipes, meta, loading, error, search, clear } = useRecipeSearch()
  const [currentQuery, setCurrentQuery] = useState("")
  const [hasSearched, setHasSearched] = useState(false)
  const [filters, setFilters] = useState({
    max_cook_time: "",
    max_prep_time: "",
    min_match: "",
    sort: "relevance",
    order: "desc",
  })

  const buildParams = useCallback(
    (query: string, page: number = 1): SearchParams => ({
      q: sanitizeInput(query),
      ...(filters.max_cook_time && { max_cook_time: Number(filters.max_cook_time) }),
      ...(filters.max_prep_time && { max_prep_time: Number(filters.max_prep_time) }),
      ...(filters.min_match && { min_match: Number(filters.min_match) }),
      sort: filters.sort,
      order: filters.order,
      page,
    }),
    [filters]
  )

  const handleSearch = useCallback(
    (query: string) => {
      setCurrentQuery(query)
      setHasSearched(true)
      search(buildParams(query))
    },
    [search, buildParams]
  )

  const handleClear = useCallback(() => {
    setCurrentQuery("")
    setHasSearched(false)
    clear()
  }, [clear])

  const handleFilterChange = useCallback(
    (key: string, value: string) => {
      setFilters((prev) => {
        const next = { ...prev, [key]: value }
        if (currentQuery || hasSearched) {
          const params: SearchParams = {
            q: sanitizeInput(currentQuery),
            ...(next.max_cook_time && { max_cook_time: Number(next.max_cook_time) }),
            ...(next.max_prep_time && { max_prep_time: Number(next.max_prep_time) }),
            ...(next.min_match && { min_match: Number(next.min_match) }),
            sort: next.sort,
            order: next.order,
            page: 1,
          }
          search(params)
        }
        return next
      })
    },
    [currentQuery, hasSearched, search]
  )

  const handlePageChange = useCallback(
    (page: number) => {
      search(buildParams(currentQuery, page))
    },
    [search, buildParams, currentQuery]
  )

  const matchedTerms = recipes.length > 0 ? recipes[0].matched_terms : []

  return (
    <>
      <Header />
      <main className="container">
        <HeroSection onSearch={handleSearch} onClear={handleClear} />

        {hasSearched && (
          <FilterBar
            maxCookTime={filters.max_cook_time}
            maxPrepTime={filters.max_prep_time}
            minMatch={filters.min_match}
            sort={filters.sort}
            order={filters.order}
            onFilterChange={handleFilterChange}
          />
        )}

        <section aria-live="polite" style={{ marginTop: "1.5rem" }}>
          {error && (
            <p style={{ color: "red", textAlign: "center" }}>Error: {error}</p>
          )}

          {loading && <LoadingState />}

          {!loading && recipes.length > 0 && (
            <>
              <RecipeCardGrid recipes={recipes} matchedTerms={matchedTerms} />
              {meta && (
                <Pagination
                  page={meta.page}
                  pages={meta.pages}
                  count={meta.count}
                  onPageChange={handlePageChange}
                />
              )}
            </>
          )}

          {!loading && recipes.length === 0 && <EmptyState hasSearched={hasSearched} />}
        </section>
      </main>
    </>
  )
}
```

- [ ] **Step 11: Wire up the entrypoint**

Update `app/frontend/entrypoints/application.tsx`:

```tsx
import { createRoot } from "react-dom/client"
import { App } from "../components/App"
import "../styles/app.css"

const container = document.getElementById("root")
if (container) {
  const root = createRoot(container)
  root.render(<App />)
}
```

- [ ] **Step 12: Verify the app compiles**

```bash
yarn vite build
```

Expected: Build completes without errors.

- [ ] **Step 13: Commit**

```bash
git add app/frontend/ test/
git commit -m "feat: add React UI components — search, filters, recipe cards, pagination

- Header with chef hat logo
- HeroSection with search bar and instructions
- FilterBar: max cook/prep time, min matches, sort/order
- RecipeCard with lazy images, star ratings, matched term highlighting
- Pagination with windowed page numbers
- Loading skeleton cards and empty state
- Mobile-first responsive grid layout
- Accessible: aria-labels, keyboard nav, aria-live results
- CSS variables for centralised theming
"
```

---

## Task 8: Frontend Component Tests

**Files:**
- Create: `test/components/RecipeCard.test.tsx`
- Create: `test/components/SearchBar.test.tsx`
- Create: `test/components/Pagination.test.tsx`

- [ ] **Step 1: Write RecipeCard tests**

Create `test/components/RecipeCard.test.tsx`:

```tsx
import { describe, it, expect } from "vitest"
import { render, screen } from "@testing-library/react"
import { RecipeCard } from "../../app/frontend/components/RecipeCard"
import type { Recipe } from "../../app/frontend/types/recipe"

const recipe: Recipe = {
  id: 1,
  title: "Garlic Chicken Pasta",
  cook_time: 30,
  prep_time: 15,
  ingredients: ["chicken breast", "garlic", "pasta", "olive oil"],
  ratings: 4,
  cuisine: "",
  category: "Pasta",
  author: "Chef",
  image_url: "https://example.com/img.jpg",
  match_score: 3,
  matched_terms: ["chicken", "garlic"],
}

describe("RecipeCard", () => {
  it("renders the recipe title", () => {
    render(<RecipeCard recipe={recipe} matchedTerms={["chicken"]} />)
    expect(screen.getByText(/Garlic/)).toBeInTheDocument()
  })

  it("renders cook and prep times", () => {
    render(<RecipeCard recipe={recipe} matchedTerms={[]} />)
    expect(screen.getByText("Cook: 30 min")).toBeInTheDocument()
    expect(screen.getByText("Prep: 15 min")).toBeInTheDocument()
  })

  it("renders the category", () => {
    render(<RecipeCard recipe={recipe} matchedTerms={[]} />)
    expect(screen.getByText("Pasta")).toBeInTheDocument()
  })

  it("bolds matched terms in the title", () => {
    render(<RecipeCard recipe={recipe} matchedTerms={["chicken"]} />)
    const strong = screen.getAllByText("Chicken")
    expect(strong.some((el) => el.tagName === "STRONG")).toBe(true)
  })

  it("renders a link to AllRecipes", () => {
    render(<RecipeCard recipe={recipe} matchedTerms={[]} />)
    const link = screen.getByText("View on AllRecipes")
    expect(link).toHaveAttribute("target", "_blank")
    expect(link).toHaveAttribute("rel", "noopener noreferrer")
  })

  it("lazy loads the image", () => {
    render(<RecipeCard recipe={recipe} matchedTerms={[]} />)
    const img = screen.getByAltText("Garlic Chicken Pasta")
    expect(img).toHaveAttribute("loading", "lazy")
  })

  it("renders star rating", () => {
    render(<RecipeCard recipe={recipe} matchedTerms={[]} />)
    expect(screen.getByLabelText("4 out of 5 stars")).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Write SearchBar tests**

Create `test/components/SearchBar.test.tsx`:

```tsx
import { describe, it, expect, vi } from "vitest"
import { render, screen, fireEvent } from "@testing-library/react"
import { SearchBar } from "../../app/frontend/components/SearchBar"

describe("SearchBar", () => {
  it("renders the input field", () => {
    render(<SearchBar onSearch={vi.fn()} onClear={vi.fn()} />)
    expect(screen.getByPlaceholderText("e.g. chicken, garlic, lemon")).toBeInTheDocument()
  })

  it("calls onSearch with the query on submit", () => {
    const onSearch = vi.fn()
    render(<SearchBar onSearch={onSearch} onClear={vi.fn()} />)

    fireEvent.change(screen.getByPlaceholderText("e.g. chicken, garlic, lemon"), {
      target: { value: "chicken, garlic" },
    })
    fireEvent.click(screen.getByText("Search"))

    expect(onSearch).toHaveBeenCalledWith("chicken, garlic")
  })

  it("shows clear button when query is not empty", () => {
    render(<SearchBar onSearch={vi.fn()} onClear={vi.fn()} />)

    fireEvent.change(screen.getByPlaceholderText("e.g. chicken, garlic, lemon"), {
      target: { value: "chicken" },
    })

    expect(screen.getByLabelText("Clear search")).toBeInTheDocument()
  })

  it("calls onClear and resets input when clear is clicked", () => {
    const onClear = vi.fn()
    render(<SearchBar onSearch={vi.fn()} onClear={onClear} />)

    fireEvent.change(screen.getByPlaceholderText("e.g. chicken, garlic, lemon"), {
      target: { value: "chicken" },
    })
    fireEvent.click(screen.getByLabelText("Clear search"))

    expect(onClear).toHaveBeenCalled()
  })
})
```

- [ ] **Step 3: Write Pagination tests**

Create `test/components/Pagination.test.tsx`:

```tsx
import { describe, it, expect, vi } from "vitest"
import { render, screen, fireEvent } from "@testing-library/react"
import { Pagination } from "../../app/frontend/components/Pagination"

describe("Pagination", () => {
  it("renders nothing when pages is 1", () => {
    const { container } = render(
      <Pagination page={1} pages={1} count={5} onPageChange={vi.fn()} />
    )
    expect(container.firstChild).toBeNull()
  })

  it("renders page buttons", () => {
    render(<Pagination page={1} pages={3} count={55} onPageChange={vi.fn()} />)
    expect(screen.getByLabelText("Page 1")).toBeInTheDocument()
    expect(screen.getByLabelText("Page 2")).toBeInTheDocument()
    expect(screen.getByLabelText("Page 3")).toBeInTheDocument()
  })

  it("disables Prev on first page", () => {
    render(<Pagination page={1} pages={3} count={55} onPageChange={vi.fn()} />)
    expect(screen.getByLabelText("Previous page")).toBeDisabled()
  })

  it("disables Next on last page", () => {
    render(<Pagination page={3} pages={3} count={55} onPageChange={vi.fn()} />)
    expect(screen.getByLabelText("Next page")).toBeDisabled()
  })

  it("calls onPageChange when a page is clicked", () => {
    const onPageChange = vi.fn()
    render(<Pagination page={1} pages={3} count={55} onPageChange={onPageChange} />)

    fireEvent.click(screen.getByLabelText("Page 2"))

    expect(onPageChange).toHaveBeenCalledWith(2)
  })

  it("shows result count", () => {
    render(<Pagination page={1} pages={3} count={55} onPageChange={vi.fn()} />)
    expect(screen.getByText("55 results")).toBeInTheDocument()
  })
})
```

- [ ] **Step 4: Run all frontend tests**

```bash
yarn vitest run
```

Expected: All tests PASS.

- [ ] **Step 5: Commit**

```bash
git add test/
git commit -m "test: add Vitest component tests for RecipeCard, SearchBar, Pagination

- RecipeCard: renders title, times, category, matched term bolding, lazy image, star rating, AllRecipes link
- SearchBar: input, submit, clear button visibility and callbacks
- Pagination: page buttons, disabled states, page change callback, result count
"
```

---

## Task 9: Deployment Config

**Files:**
- Create: `render.yaml`
- Create: `.gitignore` additions

- [ ] **Step 1: Create render.yaml**

Create `render.yaml`:

```yaml
databases:
  - name: whats-for-dinner-db
    plan: free
    databaseName: whats_for_dinner_production
    user: whats_for_dinner

services:
  - type: web
    plan: free
    name: whats-for-dinner
    runtime: ruby
    buildCommand: |
      bundle install &&
      yarn install &&
      bundle exec rake assets:precompile &&
      bundle exec rake db:migrate
    startCommand: bundle exec puma -C config/puma.rb
    envVars:
      - key: DATABASE_URL
        fromDatabase:
          name: whats-for-dinner-db
          property: connectionString
      - key: RAILS_ENV
        value: production
      - key: RAILS_MASTER_KEY
        sync: false
      - key: RUBY_VERSION
        value: 3.3.0
```

- [ ] **Step 2: Ensure .gitignore covers large files and secrets**

Add to `.gitignore` if not already present:

```
# Do not commit the large JSON data file to git — seed from local
# Uncomment the line below if the file is too large for your repo:
# db/data/recipes-en.json

# Environment
.env
.env.local

# Node
node_modules/

# Vite
public/vite*

# Ruby
tmp/
log/
```

Note: If `recipes-en.json` is small enough for the repo (~80MB compressed), keep it tracked so Render can seed. If too large, use Render's shell to upload manually.

- [ ] **Step 3: Verify the build command works locally**

```bash
RAILS_ENV=production bundle exec rake assets:precompile
```

Expected: Vite builds the frontend assets, Rails compiles them.

- [ ] **Step 4: Commit**

```bash
git add render.yaml .gitignore
git commit -m "feat: add Render deployment config

- render.yaml with free tier web service + PostgreSQL
- Build: bundle install, yarn install, assets precompile, db migrate
- Start: puma
"
```

---

## Task 10: Semgrep Security Scan + Final Verification

**Files:** None (scan only)

- [ ] **Step 1: Run all backend tests**

```bash
bundle exec rspec
```

Expected: All tests PASS.

- [ ] **Step 2: Run all frontend tests**

```bash
yarn vitest run
```

Expected: All tests PASS.

- [ ] **Step 3: Run Semgrep scan**

```bash
semgrep scan --config auto app/ config/
```

Review findings and fix any high/medium severity issues.

- [ ] **Step 4: Verify the app runs end-to-end locally**

```bash
bin/dev
```

Open `http://localhost:3000` in browser. Verify:
- Page loads with header, hero section, search bar
- Search for "chicken, garlic" returns results
- Filters work (cook time, prep time)
- Pagination works
- Recipe cards show images, stars, matched terms in bold
- "View on AllRecipes" opens correct URL in new tab
- Clear button resets the search

- [ ] **Step 5: Final commit**

```bash
git add -A
git commit -m "chore: final cleanup after security scan and e2e verification
"
```
