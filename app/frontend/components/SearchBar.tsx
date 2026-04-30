import { useState, type FormEvent } from "react"

interface SearchBarProps {
  onSearch: (query: string) => void
  onClear: () => void
}

const PLACEHOLDER = "e.g. chicken, garlic, lemon"

export function SearchBar({ onSearch, onClear }: SearchBarProps) {
  const [query, setQuery] = useState("")

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    onSearch(query)
  }

  const handleClear = () => {
    setQuery("")
    onClear()
  }

  return (
    <form onSubmit={handleSubmit} className="search-bar">
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={PLACEHOLDER}
        aria-label="Search ingredients (comma-separated)"
        className="search-bar__input"
      />
      <button type="submit" className="search-bar__submit">
        Search
      </button>
      {query && (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Clear search"
          className="search-bar__clear"
        >
          Clear
        </button>
      )}
    </form>
  )
}
