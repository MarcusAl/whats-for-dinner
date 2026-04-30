import { useState, useCallback } from "react"
import { Header } from "./Header"
import { HeroSection } from "./HeroSection"
import { FilterBar } from "./FilterBar"
import { RecipeCardGrid } from "./RecipeCardGrid"
import { Pagination } from "./Pagination"
import { LoadingState } from "./LoadingState"
import { EmptyState } from "./EmptyState"
import { useRecipeSearch } from "../hooks/useRecipeSearch"
import { sanitizeInput } from "../utils/sanitize"
import type { SearchParams } from "../types/recipe"

const DEFAULT_FILTERS = {
  max_cook_time: "",
  max_prep_time: "",
  min_match: "",
  sort: "ratings",
  order: "desc",
} as const

type Filters = Record<keyof typeof DEFAULT_FILTERS, string>

export function App() {
  const { recipes, meta, loading, error, search, clear } = useRecipeSearch()
  const [currentQuery, setCurrentQuery] = useState("")
  const [searchTerms, setSearchTerms] = useState<string[]>([])
  const [hasSearched, setHasSearched] = useState(false)
  const [filters, setFilters] = useState<Filters>({ ...DEFAULT_FILTERS })

  const buildParams = useCallback(
    (query: string, filterState: Filters, page: number = 1): SearchParams => ({
      q: sanitizeInput(query),
      ...(filterState.max_cook_time && { max_cook_time: Number(filterState.max_cook_time) }),
      ...(filterState.max_prep_time && { max_prep_time: Number(filterState.max_prep_time) }),
      ...(filterState.min_match && { min_match: Number(filterState.min_match) }),
      sort: filterState.sort,
      order: filterState.order,
      page,
    }),
    []
  )

  const handleSearch = useCallback(
    (query: string) => {
      const terms = query.split(",").map((t) => t.trim()).filter(Boolean)
      setCurrentQuery(query)
      setSearchTerms(terms)
      setHasSearched(true)
      search(buildParams(query, filters))
    },
    [search, buildParams, filters]
  )

  const handleClear = useCallback(() => {
    setCurrentQuery("")
    setSearchTerms([])
    setHasSearched(false)
    setFilters({ ...DEFAULT_FILTERS })
    clear()
  }, [clear])

  const handleFilterChange = useCallback(
    (changes: Partial<Filters>) => {
      setFilters((prev) => {
        const next = { ...prev, ...changes }
        if (currentQuery || hasSearched) {
          search(buildParams(currentQuery, next))
        }
        return next
      })
    },
    [currentQuery, hasSearched, search, buildParams]
  )

  const handlePageChange = useCallback(
    (page: number) => {
      search(buildParams(currentQuery, filters, page))
    },
    [search, buildParams, currentQuery, filters]
  )

  return (
    <>
      <Header />
      <main className="container">
        <HeroSection onSearch={handleSearch} onClear={handleClear} />

        {hasSearched && (
          <FilterBar
            maxCookTime={filters.max_cook_time}
            maxPrepTime={filters.max_prep_time}
            minMatch={filters.min_match}
            sort={filters.sort}
            order={filters.order}
            onFilterChange={handleFilterChange}
          />
        )}

        <section aria-live="polite" className="results">
          {error && <p className="results__error">Error: {error}</p>}

          {loading && <LoadingState />}

          {!loading && recipes.length > 0 && (
            <>
              <RecipeCardGrid recipes={recipes} searchTerms={searchTerms} />
              {meta && (
                <Pagination
                  page={meta.page}
                  pages={meta.pages}
                  count={meta.count}
                  onPageChange={handlePageChange}
                />
              )}
            </>
          )}

          {!loading && recipes.length === 0 && <EmptyState hasSearched={hasSearched} />}
        </section>
      </main>
    </>
  )
}
