# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[8.1].define(version: 2026_04_30_150400) do
  # These are extensions that must be enabled in order to support this database
  enable_extension "pg_catalog.plpgsql"
  enable_extension "pg_trgm"

  create_table "recipes", force: :cascade do |t|
    t.string "author"
    t.string "category"
    t.integer "cook_time"
    t.datetime "created_at", null: false
    t.string "cuisine"
    t.text "image_url"
    t.text "ingredients", default: [], array: true
    t.integer "prep_time"
    t.integer "ratings"
    t.string "title", null: false
    t.datetime "updated_at", null: false
    t.index "immutable_array_to_string(ingredients, ' '::text) gin_trgm_ops", name: "index_recipes_on_ingredients_trigram", using: :gin
    t.index ["cook_time"], name: "index_recipes_on_cook_time"
    t.index ["prep_time"], name: "index_recipes_on_prep_time"
    t.index ["ratings"], name: "index_recipes_on_ratings"
  end
end
