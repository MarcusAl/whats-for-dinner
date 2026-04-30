import { useState } from "react"

interface PaginationProps {
  page: number
  pages: number
  count: number
  onPageChange: (page: number) => void
}

export function Pagination({ page, pages, count, onPageChange }: PaginationProps) {
  const [jumpValue, setJumpValue] = useState("")

  if (pages <= 1) return null

  const handleJump = () => {
    const target = Number(jumpValue)
    if (target >= 1 && target <= pages) {
      onPageChange(target)
      setJumpValue("")
    }
  }

  return (
    <nav aria-label="Pagination" className="pagination">
      <span className="pagination__count">{count} results</span>
      <button
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        aria-label="Previous page"
        className="pagination__btn"
      >
        Prev
      </button>
      <span className="pagination__info">
        Page {page} of {pages}
      </span>
      <button
        onClick={() => onPageChange(page + 1)}
        disabled={page >= pages}
        aria-label="Next page"
        className="pagination__btn"
      >
        Next
      </button>
      <div className="pagination__jump">
        <input
          type="number"
          min={1}
          max={pages}
          value={jumpValue}
          onChange={(e) => setJumpValue(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleJump()}
          placeholder="#"
          aria-label="Jump to page"
          className="pagination__jump-input"
        />
        <button
          onClick={handleJump}
          className="pagination__jump-btn"
          aria-label="Go to page"
        >
          Go
        </button>
      </div>
    </nav>
  )
}
