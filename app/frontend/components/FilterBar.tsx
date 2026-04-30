interface FilterBarProps {
  maxCookTime: string
  maxPrepTime: string
  minMatch: string
  sort: string
  order: string
  onFilterChange: (changes: Record<string, string>) => void
}

const TIME_OPTIONS = [
  { label: "Any", value: "" },
  { label: "15 min", value: "15" },
  { label: "30 min", value: "30" },
  { label: "45 min", value: "45" },
  { label: "60 min", value: "60" },
  { label: "90 min", value: "90" },
] as const

const MIN_MATCH_OPTIONS = [1, 2, 3, 4, 5] as const

const SORT_OPTIONS = [
  { label: "Highest rated", value: "ratings-desc" },
  { label: "Lowest rated", value: "ratings-asc" },
  { label: "Quickest to cook", value: "cook_time-asc" },
  { label: "Longest to cook", value: "cook_time-desc" },
  { label: "Least prep", value: "prep_time-asc" },
  { label: "Most prep", value: "prep_time-desc" },
] as const

export function FilterBar({ maxCookTime, maxPrepTime, minMatch, sort, order, onFilterChange }: FilterBarProps) {
  const sortValue = `${sort}-${order}`

  const handleSortChange = (combined: string) => {
    const [newSort, newOrder] = combined.split("-")
    onFilterChange({ sort: newSort, order: newOrder })
  }

  return (
    <div className="filter-bar">
      <div className="filter-bar__group">
        <div className="filter-bar__label">Max Cook Time</div>
        <div className="filter-bar__hint">Only show recipes under this time</div>
        <select
          value={maxCookTime}
          onChange={(e) => onFilterChange({ max_cook_time: e.target.value })}
          aria-label="Maximum cook time"
          className="filter-bar__select"
        >
          {TIME_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      <div className="filter-bar__group">
        <div className="filter-bar__label">Max Prep Time</div>
        <div className="filter-bar__hint">Only show recipes under this time</div>
        <select
          value={maxPrepTime}
          onChange={(e) => onFilterChange({ max_prep_time: e.target.value })}
          aria-label="Maximum prep time"
          className="filter-bar__select"
        >
          {TIME_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      <div className="filter-bar__group">
        <div className="filter-bar__label">Min Matches</div>
        <div className="filter-bar__hint">At least this many of your ingredients</div>
        <select
          value={minMatch}
          onChange={(e) => onFilterChange({ min_match: e.target.value })}
          aria-label="Minimum ingredient matches"
          className="filter-bar__select"
        >
          <option value="">Any</option>
          {MIN_MATCH_OPTIONS.map((n) => (
            <option key={n} value={n}>{n}+</option>
          ))}
        </select>
      </div>

      <div className="filter-bar__group">
        <div className="filter-bar__label">Sort</div>
        <div className="filter-bar__hint">Change the order of results</div>
        <select
          value={sortValue}
          onChange={(e) => handleSortChange(e.target.value)}
          aria-label="Sort results"
          className="filter-bar__select"
        >
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>
    </div>
  )
}
