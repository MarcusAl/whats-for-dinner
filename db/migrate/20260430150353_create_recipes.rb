class CreateRecipes < ActiveRecord::Migration[8.1]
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
  end
end
