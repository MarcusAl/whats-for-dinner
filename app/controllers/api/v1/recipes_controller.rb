# frozen_string_literal: true

module Api
  module V1
    class RecipesController < ApplicationController
      ITEMS_PER_PAGE = 20

      def index
        service = RecipeSearchService.new(search_params)
        result = service.call

        pagy, recipes = pagy_array(
          result[:recipes].to_a,
          items: ITEMS_PER_PAGE,
          page: params[:page] || 1
        )

        render json: {
          data: recipes.map { |r| serialize_recipe(r, result[:ingredients]) },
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

      def serialize_recipe(recipe, searched_ingredients)
        ingredient_text = recipe.ingredients.to_s.downcase
        matched = searched_ingredients.select { |ing| ingredient_text.include?(ing.downcase) }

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
