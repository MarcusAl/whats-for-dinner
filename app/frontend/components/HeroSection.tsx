import { SearchBar } from "./SearchBar"

interface HeroSectionProps {
  onSearch: (query: string) => void
  onClear: () => void
}

const DESCRIPTION = "Enter the ingredients you have, separated by commas. Recipes needing the fewest extra ingredients are shown first."

export function HeroSection({ onSearch, onClear }: HeroSectionProps) {
  return (
    <section className="hero">
      <p className="hero__description">{DESCRIPTION}</p>
      <div className="hero__search">
        <SearchBar onSearch={onSearch} onClear={onClear} />
      </div>
    </section>
  )
}
