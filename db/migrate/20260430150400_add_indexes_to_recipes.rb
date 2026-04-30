class AddIndexesToRecipes < ActiveRecord::Migration[8.1]
  def change
    add_index :recipes, :cook_time
    add_index :recipes, :prep_time
    add_index :recipes, :ratings
    add_index :recipes, :ingredients, using: :gin, opclass: :gin_trgm_ops
  end
end
