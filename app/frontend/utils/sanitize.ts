export function sanitizeInput(value: string): string {
  const div = document.createElement("div")
  div.textContent = value
  return div.innerHTML
}

export function buildSearchUrl(params: Record<string, string | number | undefined>): string {
  const url = new URL("/api/v1/recipes", window.location.origin)

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      url.searchParams.set(key, String(value))
    }
  })

  return url.toString()
}
