export interface Recipe {
  id: number
  title: string
  cook_time: number | null
  prep_time: number | null
  ingredients: string
  ratings: number | null
  cuisine: string
  category: string
  author: string
  image_url: string | null
  match_score: number
  matched_terms: string[]
}

export interface SearchMeta {
  page: number
  pages: number
  count: number
}

export interface SearchResponse {
  data: Recipe[]
  meta: SearchMeta
}

export interface SearchParams {
  q: string
  max_cook_time?: number
  max_prep_time?: number
  min_match?: number
  sort?: string
  order?: string
  page?: number
}
