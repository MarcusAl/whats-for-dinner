import { useState, useCallback } from "react"
import type { Recipe, SearchMeta, SearchParams } from "../types/recipe"
import { buildSearchUrl } from "../utils/sanitize"

interface UseRecipeSearchReturn {
  recipes: Recipe[]
  meta: SearchMeta | null
  loading: boolean
  error: string | null
  search: (params: SearchParams) => void
  clear: () => void
}

export function useRecipeSearch(): UseRecipeSearchReturn {
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [meta, setMeta] = useState<SearchMeta | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const search = useCallback((params: SearchParams) => {
    setLoading(true)
    setError(null)

    const url = buildSearchUrl(params as Record<string, string | number | undefined>)

    fetch(url, {
      headers: { Accept: "application/json" },
    })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        return response.json()
      })
      .then(({ data, meta: responseMeta }) => {
        setRecipes(data)
        setMeta(responseMeta)
        setLoading(false)
      })
      .catch((err) => {
        setError(err.message)
        setLoading(false)
      })
  }, [])

  const clear = useCallback(() => {
    setRecipes([])
    setMeta(null)
    setError(null)
  }, [])

  return { recipes, meta, loading, error, search, clear }
}
