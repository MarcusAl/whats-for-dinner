import { renderHook, act, waitFor } from "@testing-library/react"
import { useRecipeSearch } from "../../app/frontend/hooks/useRecipeSearch"
import { RECIPE_FIXTURE, EMPTY_META } from "../fixtures/recipes"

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
        data: [RECIPE_FIXTURE],
        meta: { page: 1, pages: 1, count: 1 },
      }),
    } as Response)

    const { result } = renderHook(() => useRecipeSearch())

    act(() => {
      result.current.search({ q: "chicken" })
    })

    await waitFor(() => {
      expect(result.current.recipes).toHaveLength(1)
      expect(result.current.recipes[0].title).toBe("Garlic Chicken Pasta")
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
