import type { Recipe } from "../../app/frontend/types/recipe"

export const RECIPE_FIXTURE: Recipe = {
  id: 1,
  title: "Garlic Chicken Pasta",
  cook_time: 30,
  prep_time: 15,
  ingredients: "chicken breast, garlic, pasta, olive oil",
  ratings: 4,
  cuisine: "",
  category: "Pasta",
  author: "Chef",
  image_url: "https://example.com/img.jpg",
  match_score: 3,
  matched_terms: ["chicken", "garlic"],
}

export const EMPTY_META = { page: 1, pages: 0, count: 0 } as const
