interface StarRatingProps {
  rating: number | null
}

const MAX_STARS = 5

export function StarRating({ rating }: StarRatingProps) {
  if (rating === null) return <span aria-label="No rating">—</span>

  const stars = Math.min(Math.max(rating, 0), MAX_STARS)

  return (
    <span aria-label={`${stars} out of ${MAX_STARS} stars`} role="img">
      {Array.from({ length: MAX_STARS }, (_, i) => (
        <span key={i} className={i < stars ? "star--filled" : "star--empty"}>
          ★
        </span>
      ))}
    </span>
  )
}
