# frozen_string_literal: true

# Builds the SQL query for recipe search with scoring and sorting.
#
# Sort priority (when search ingredients are present):
#   1. Fewest missing ingredients first (missing_count ASC)
#      — recipes where you need to buy the least extra items rank highest
#   2. User-selected sort (e.g. ratings, cook_time) as secondary tiebreaker
#   3. Stable tiebreaker by id to ensure deterministic ordering
#
class RecipeSearchQuery
  VALID_SORT_COLUMNS = %w[relevance ratings cook_time prep_time].freeze
  VALID_ORDERS = %w[asc desc].freeze

  def initialize(ingredients:, max_cook_time: nil, max_prep_time: nil, min_match: nil, sort: nil, order: nil)
    @ingredients = ingredients
    @max_cook_time = max_cook_time
    @max_prep_time = max_prep_time
    @min_match = min_match
    @sort = sort.to_s
    @order = order.to_s
  end

  def call
    scope = Recipe.all

    if @ingredients.any?
      scope = apply_search(scope)
      scope = apply_min_match(scope) if @min_match.present?
    else
      scope = scope.select("recipes.*, 0 AS match_score, 0 AS ingredient_match_count, 0 AS missing_count")
    end

    scope = scope.where("cook_time <= ?", @max_cook_time.to_i) if @max_cook_time.present?
    scope = scope.where("prep_time <= ?", @max_prep_time.to_i) if @max_prep_time.present?
    apply_sort(scope)
  end

  private

  def apply_search(scope)
    score = score_sql
    ing_count = ingredient_count_sql
    missing = missing_count_sql

    scope.select("recipes.*, (#{score})::integer AS match_score, (#{ing_count})::integer AS ingredient_match_count, (#{missing})::integer AS missing_count")
         .where("(#{score}) > 0")
  end

  def apply_min_match(scope)
    count_parts = @ingredients.map do |ingredient|
      "CASE WHEN ingredients ILIKE #{like_pattern(ingredient)} THEN 1 ELSE 0 END"
    end
    scope.where("(#{count_parts.join(' + ')}) >= ?", @min_match.to_i)
  end

  def apply_sort(scope)
    direction = @order.in?(VALID_ORDERS) ? @order.upcase : "DESC"
    sort_column = @sort.in?(VALID_SORT_COLUMNS) ? @sort : "relevance"

    if @ingredients.any?
      case sort_column
      when "relevance"
        scope.order(Arel.sql("missing_count ASC, ingredient_match_count DESC, match_score DESC, id ASC"))
      else
        scope.order(Arel.sql("missing_count ASC, #{sort_column} #{direction} NULLS LAST, id ASC"))
      end
    else
      scope.order(created_at: :desc)
    end
  end

  def score_sql
    parts = @ingredients.map.with_index do |ingredient, index|
      weight = @ingredients.length - index
      "CASE WHEN ingredients ILIKE #{like_pattern(ingredient)} THEN #{weight} ELSE 0 END"
    end
    parts.join(" + ")
  end

  def ingredient_count_sql
    conditions = @ingredients.map { |ingredient| "trim(ing) ILIKE #{like_pattern(ingredient)}" }
    "(SELECT COUNT(*) FROM unnest(string_to_array(ingredients, ',')) AS ing WHERE #{conditions.join(' OR ')})"
  end

  def missing_count_sql
    conditions = @ingredients.map { |ingredient| "trim(ing) ILIKE #{like_pattern(ingredient)}" }
    "(SELECT COUNT(*) FROM unnest(string_to_array(ingredients, ',')) AS ing WHERE NOT (#{conditions.join(' OR ')}))"
  end

  def like_pattern(term)
    ActiveRecord::Base.connection.quote("%#{ActiveRecord::Base.sanitize_sql_like(term)}%")
  end
end
