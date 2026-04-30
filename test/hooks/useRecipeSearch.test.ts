import { renderHook, act, waitFor } from "@testing-library/react"
import { useRecipeSearch } from "../../app/frontend/hooks/useRecipeSearch"

const MOCK_RECIPE = {
  id: 1,
  title: "Test Recipe",
  cook_time: 30,
  prep_time: 15,
  ingredients: "chicken, garlic",
  ratings: 4,
  cuisine: "",
  category: "Chicken",
  author: "Chef",
  image_url: "https://example.com/img.jpg",
  match_score: 3,
  matched_terms: ["chicken"],
} as const

const EMPTY_META = { page: 1, pages: 0, count: 0 } as const

describe("useRecipeSearch", () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it("starts with empty state", () => {
    const { result } = renderHook(() => useRecipeSearch())

    expect(result.current.recipes).toEqual([])
    expect(result.current.loading).toBe(false)
    expect(result.current.error).toBeNull()
  })

  it("sets loading to true during fetch", async () => {
    vi.spyOn(global, "fetch").mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve({
        ok: true,
        json: () => Promise.resolve({ data: [], meta: EMPTY_META }),
      } as Response), 100))
    )

    const { result } = renderHook(() => useRecipeSearch())

    act(() => {
      result.current.search({ q: "chicken" })
    })

    expect(result.current.loading).toBe(true)
  })

  it("fetches recipes and updates state", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({
        data: [MOCK_RECIPE],
        meta: { page: 1, pages: 1, count: 1 },
      }),
    } as Response)

    const { result } = renderHook(() => useRecipeSearch())

    act(() => {
      result.current.search({ q: "chicken" })
    })

    await waitFor(() => {
      expect(result.current.recipes).toHaveLength(1)
      expect(result.current.recipes[0].title).toBe("Test Recipe")
      expect(result.current.loading).toBe(false)
    })
  })

  it("sets error on fetch failure", async () => {
    vi.spyOn(global, "fetch").mockRejectedValue(new Error("Network error"))

    const { result } = renderHook(() => useRecipeSearch())

    act(() => {
      result.current.search({ q: "chicken" })
    })

    await waitFor(() => {
      expect(result.current.error).toBe("Network error")
      expect(result.current.loading).toBe(false)
    })
  })
})
