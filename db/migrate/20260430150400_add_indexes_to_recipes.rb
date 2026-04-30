class AddIndexesToRecipes < ActiveRecord::Migration[8.1]
  def up
    add_index :recipes, :cook_time
    add_index :recipes, :prep_time
    add_index :recipes, :ratings

    # PostgreSQL requires an IMMUTABLE function for expression indexes.
    # array_to_string is STABLE, so we wrap it in an IMMUTABLE helper function.
    execute <<-SQL
      CREATE OR REPLACE FUNCTION immutable_array_to_string(text[], text)
      RETURNS text
      LANGUAGE sql
      IMMUTABLE STRICT PARALLEL SAFE
      AS $$ SELECT array_to_string($1, $2) $$;

      CREATE INDEX index_recipes_on_ingredients_trigram
      ON recipes
      USING gin (immutable_array_to_string(ingredients, ' ') gin_trgm_ops);
    SQL
  end

  def down
    remove_index :recipes, :cook_time
    remove_index :recipes, :prep_time
    remove_index :recipes, :ratings

    execute <<-SQL
      DROP INDEX IF EXISTS index_recipes_on_ingredients_trigram;
      DROP FUNCTION IF EXISTS immutable_array_to_string(text[], text);
    SQL
  end
end
