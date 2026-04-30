const SKELETON_COUNT = 6

export function LoadingState() {
  return (
    <div className="recipe-grid">
      {Array.from({ length: SKELETON_COUNT }, (_, i) => (
        <div key={i} className="recipe-card">
          <div className="skeleton skeleton--image" />
          <div className="skeleton__body">
            <div className="skeleton skeleton--title" />
            <div className="skeleton skeleton--text" />
            <div className="skeleton skeleton--text-wide" />
          </div>
        </div>
      ))}
    </div>
  )
}
