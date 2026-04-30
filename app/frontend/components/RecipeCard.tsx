import type { Recipe } from "../types/recipe"
import { StarRating } from "./StarRating"

interface RecipeCardProps {
  recipe: Recipe
  searchTerms: string[]
}

const GOOGLE_SHOPPING_URL = "https://www.google.com/search?tbm=shop&q="
const ALLRECIPES_SEARCH_URL = "https://www.allrecipes.com/search?q="

function categorizeIngredients(ingredientStr: string, searchTerms: string[]) {
  const all = ingredientStr.split(",").map((s) => s.trim()).filter(Boolean)
  const lowerTerms = searchTerms.map((t) => t.toLowerCase())

  const have: string[] = []
  const need: string[] = []

  for (const ingredient of all) {
    const isMatched = lowerTerms.some((term) => ingredient.toLowerCase().includes(term))
    if (isMatched) {
      have.push(ingredient)
    } else {
      need.push(ingredient)
    }
  }

  return { all, have, need }
}

export function RecipeCard({ recipe, searchTerms }: RecipeCardProps) {
  const { all, have, need } = categorizeIngredients(recipe.ingredients, searchTerms)
  const allRecipesUrl = `${ALLRECIPES_SEARCH_URL}${encodeURIComponent(recipe.title)}`

  return (
    <article className="recipe-card">
      <img
        src={recipe.image_url || ""}
        alt={recipe.title}
        loading="lazy"
        className="recipe-card__image"
        onError={(e) => {
          e.currentTarget.style.display = "none"
        }}
      />

      <div className="recipe-card__body">
        <h3 className="recipe-card__title">{recipe.title}</h3>

        <StarRating rating={recipe.ratings} />

        <div className="recipe-card__meta">
          {recipe.cook_time !== null && <span>Cook: {recipe.cook_time} min</span>}
          {recipe.prep_time !== null && <span>Prep: {recipe.prep_time} min</span>}
        </div>

        {recipe.category && (
          <span className="recipe-card__category">{recipe.category}</span>
        )}

        {searchTerms.length > 0 && (
          <>
            <p className="recipe-card__match-count">
              {have.length}/{all.length} ingredients matched
            </p>

            {have.length > 0 && (
              <p className="recipe-card__have">
                <strong>You have:</strong> {have.join(", ")}
              </p>
            )}

            {need.length > 0 && (
              <p className="recipe-card__need">
                <strong>Need to buy:</strong>{" "}
                {need.map((item, i) => (
                  <span key={`${item}-${i}`}>
                    <a
                      href={`${GOOGLE_SHOPPING_URL}${encodeURIComponent(item)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {item}
                    </a>
                    {i < need.length - 1 && ", "}
                  </span>
                ))}
              </p>
            )}
          </>
        )}

        {searchTerms.length === 0 && (
          <p className="recipe-card__ingredients">
            <strong>Ingredients:</strong> {recipe.ingredients}
          </p>
        )}

        <a
          href={allRecipesUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="recipe-card__link"
        >
          View on AllRecipes
        </a>
      </div>
    </article>
  )
}
