interface FilterBarProps {
  maxCookTime: string
  maxPrepTime: string
  minMatch: string
  sort: string
  order: string
  onFilterChange: (key: string, value: string) => void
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

export function FilterBar({ maxCookTime, maxPrepTime, minMatch, sort, order, onFilterChange }: FilterBarProps) {
  return (
    <div className="filter-bar">
      <div>
        <div className="filter-bar__label">Max Cook Time</div>
        <select
          value={maxCookTime}
          onChange={(e) => onFilterChange("max_cook_time", e.target.value)}
          aria-label="Maximum cook time"
          className="filter-bar__select"
        >
          {TIME_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      <div>
        <div className="filter-bar__label">Max Prep Time</div>
        <select
          value={maxPrepTime}
          onChange={(e) => onFilterChange("max_prep_time", e.target.value)}
          aria-label="Maximum prep time"
          className="filter-bar__select"
        >
          {TIME_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      <div>
        <div className="filter-bar__label">Min Matches</div>
        <select
          value={minMatch}
          onChange={(e) => onFilterChange("min_match", e.target.value)}
          aria-label="Minimum ingredient matches"
          className="filter-bar__select"
        >
          <option value="">Any</option>
          {MIN_MATCH_OPTIONS.map((n) => (
            <option key={n} value={n}>{n}+</option>
          ))}
        </select>
      </div>

      <div>
        <div className="filter-bar__label">Sort By</div>
        <select
          value={sort}
          onChange={(e) => onFilterChange("sort", e.target.value)}
          aria-label="Sort results by"
          className="filter-bar__select"
        >
          <option value="relevance">Relevance</option>
          <option value="ratings">Rating</option>
          <option value="cook_time">Cook Time</option>
          <option value="prep_time">Prep Time</option>
        </select>
      </div>

      <div>
        <div className="filter-bar__label">Order</div>
        <select
          value={order}
          onChange={(e) => onFilterChange("order", e.target.value)}
          aria-label="Sort order"
          className="filter-bar__select"
        >
          <option value="desc">High to Low</option>
          <option value="asc">Low to High</option>
        </select>
      </div>
    </div>
  )
}
