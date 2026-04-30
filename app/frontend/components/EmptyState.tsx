interface EmptyStateProps {
  hasSearched: boolean
}

export function EmptyState({ hasSearched }: EmptyStateProps) {
  if (!hasSearched) return null

  return (
    <div className="empty-state">
      <p className="empty-state__title">No recipes found</p>
      <p className="empty-state__text">
        Try adjusting your ingredients or filters
      </p>
    </div>
  )
}
