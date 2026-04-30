# frozen_string_literal: true

class RecipeSearchService
  MAX_INGREDIENTS = 10
  MAX_INGREDIENT_LENGTH = 50

  def initialize(params = {})
    @raw_query = params[:q].to_s
    @max_cook_time = params[:max_cook_time]
    @max_prep_time = params[:max_prep_time]
    @min_match = params[:min_match]
    @sort = params[:sort].to_s
    @order = params[:order].to_s
  end

  def call
    ingredients = sanitize_query(@raw_query)
    recipes = ::RecipeSearchQuery.new(
      ingredients: ingredients,
      max_cook_time: @max_cook_time,
      max_prep_time: @max_prep_time,
      min_match: @min_match,
      sort: @sort,
      order: @order
    ).call

    { recipes: recipes, ingredients: ingredients }
  end

  private

  def sanitize_query(raw)
    raw.split(",").map do |term|
      ActionView::Base.full_sanitizer.sanitize(term).strip.truncate(MAX_INGREDIENT_LENGTH, omission: "")
    end.reject(&:blank?).first(MAX_INGREDIENTS)
  end
end
