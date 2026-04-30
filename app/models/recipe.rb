# frozen_string_literal: true

class Recipe < ApplicationRecord
  validates :title, presence: true
  validates :ingredients, presence: true

  scope :by_max_cook_time, ->(minutes) { where("cook_time <= ?", minutes) }
  scope :by_max_prep_time, ->(minutes) { where("prep_time <= ?", minutes) }
end
