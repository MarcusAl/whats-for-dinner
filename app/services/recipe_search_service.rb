# frozen_string_literal: true

class RecipeSearchService
  MAX_TERMS = 10
  MAX_TERM_LENGTH = 50
  VALID_SORT_COLUMNS = %w[relevance ratings cook_time prep_time].freeze
  VALID_ORDERS = %w[asc desc].freeze

  def initialize(params = {})
    @raw_query = params[:q].to_s
    @max_cook_time = params[:max_cook_time]
    @max_prep_time = params[:max_prep_time]
    @min_match = params[:min_match]
    @sort = params[:sort].to_s
    @order = params[:order].to_s
  end

  def call
    terms = sanitize_query(@raw_query)
    recipes = build_query(terms)
    { recipes: recipes, terms: terms }
  end

  private

  def sanitize_query(raw)
    raw.split(",").map do |term|
      stripped = ActionView::Base.full_sanitizer.sanitize(term).strip.truncate(MAX_TERM_LENGTH, omission: "")
      stripped
    end.reject(&:blank?).first(MAX_TERMS)
  end

  def build_query(terms)
    scope = Recipe.all
    if terms.any?
      scope = apply_search(scope, terms)
      scope = apply_min_match(scope, terms) if @min_match.present?
    else
      scope = scope.select("recipes.*, 0 AS match_score")
    end
    scope = scope.where("cook_time <= ?", @max_cook_time.to_i) if @max_cook_time.present?
    scope = scope.where("prep_time <= ?", @max_prep_time.to_i) if @max_prep_time.present?
    apply_sort(scope, terms)
  end

  def score_sql(terms)
    parts = terms.map.with_index do |term, index|
      weight = terms.length - index
      "CASE WHEN ingredients ILIKE #{like_pattern_placeholder(term)} THEN #{weight} ELSE 0 END"
    end
    parts.join(" + ")
  end

  def like_pattern_placeholder(term)
    ActiveRecord::Base.connection.quote("%#{ActiveRecord::Base.sanitize_sql_like(term)}%")
  end

  def apply_search(scope, terms)
    sql = score_sql(terms)
    scope.select("recipes.*, (#{sql})::integer AS match_score")
         .where("(#{sql}) > 0")
  end

  def apply_min_match(scope, terms)
    count_parts = terms.map do |term|
      "CASE WHEN ingredients ILIKE #{like_pattern_placeholder(term)} THEN 1 ELSE 0 END"
    end
    scope.where("(#{count_parts.join(' + ')}) >= ?", @min_match.to_i)
  end

  def apply_sort(scope, terms)
    direction = @order.in?(VALID_ORDERS) ? @order.upcase : "DESC"
    sort_column = @sort.in?(VALID_SORT_COLUMNS) ? @sort : "relevance"

    if terms.any?
      case sort_column
      when "relevance"
        scope.order(Arel.sql("match_score DESC, id ASC"))
      else
        scope.order(Arel.sql("match_score DESC, #{sort_column} #{direction} NULLS LAST, id ASC"))
      end
    else
      scope.order(created_at: :desc)
    end
  end
end
