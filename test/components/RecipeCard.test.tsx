import { render, screen } from "@testing-library/react"
import { RecipeCard } from "../../app/frontend/components/RecipeCard"
import { RECIPE_FIXTURE } from "../fixtures/recipes"

function renderCard(searchTerms: string[] = []) {
  return render(<RecipeCard recipe={RECIPE_FIXTURE} searchTerms={searchTerms} />)
}

describe("RecipeCard", () => {
  it("renders the recipe title", () => {
    renderCard()
    expect(screen.getByText("Garlic Chicken Pasta")).toBeInTheDocument()
  })

  it("renders cook and prep times", () => {
    renderCard()
    expect(screen.getByText("Cook: 30 min")).toBeInTheDocument()
    expect(screen.getByText("Prep: 15 min")).toBeInTheDocument()
  })

  it("renders the category", () => {
    renderCard()
    expect(screen.getByText("Pasta")).toBeInTheDocument()
  })

  it("shows ingredient match count when search terms exist", () => {
    renderCard(["chicken", "garlic"])
    expect(screen.getByText("2/4 ingredients matched")).toBeInTheDocument()
  })

  it("shows 'You have' list for matched ingredients", () => {
    renderCard(["chicken"])
    expect(screen.getByText(/You have:/)).toBeInTheDocument()
  })

  it("shows 'Need to buy' with shopping links for unmatched ingredients", () => {
    renderCard(["chicken"])
    expect(screen.getByText(/Need to buy:/)).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "garlic" })).toHaveAttribute("target", "_blank")
  })

  it("renders a link to AllRecipes", () => {
    renderCard()
    const link = screen.getByRole("link", { name: "View on AllRecipes" })
    expect(link).toHaveAttribute("target", "_blank")
    expect(link).toHaveAttribute("rel", "noopener noreferrer")
  })

  it("lazy loads the image", () => {
    renderCard()
    expect(screen.getByAltText("Garlic Chicken Pasta")).toHaveAttribute("loading", "lazy")
  })

  it("renders star rating", () => {
    renderCard()
    expect(screen.getByLabelText("4 out of 5 stars")).toBeInTheDocument()
  })

  it("shows plain ingredients when no search terms", () => {
    renderCard()
    expect(screen.getByText(/Ingredients:/)).toBeInTheDocument()
  })
})
