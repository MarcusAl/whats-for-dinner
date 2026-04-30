import type { Recipe } from "../types/recipe"
import { RecipeCard } from "./RecipeCard"

interface RecipeCardGridProps {
  recipes: Recipe[]
  searchTerms: string[]
}

export function RecipeCardGrid({ recipes, searchTerms }: RecipeCardGridProps) {
  return (
    <div className="recipe-grid">
      {recipes.map((recipe) => (
        <RecipeCard key={recipe.id} recipe={recipe} searchTerms={searchTerms} />
      ))}
    </div>
  )
}
