interface PaginationProps {
  page: number
  pages: number
  count: number
  onPageChange: (page: number) => void
}

export function Pagination({ page, pages, count, onPageChange }: PaginationProps) {
  if (pages <= 1) return null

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
    </nav>
  )
}
