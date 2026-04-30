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
