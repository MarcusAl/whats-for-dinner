# What's for Dinner — Design Spec

## Problem Statement

Create a web application that helps users find the most relevant recipes they can prepare with ingredients they have at home.

## Architecture

**Approach:** Rails 8 monolith with embedded React SPA via Vite Ruby.

- Rails serves a single HTML shell at the root
- React (TypeScript) handles all UI client-side
- Rails exposes a JSON API at `/api/v1/recipes`
- No user authentication required — public recipe search
- Single deployable unit on Render

### Why This Approach

- Demonstrates both Rails API and React skills (Ruby/React role)
- Avoids CORS complexity of separate frontend/backend
- Single deploy target — simple infrastructure
- Clean test boundaries: RSpec for API, Vitest for UI

## Data Model

### `recipes` table

| Column      | Type          | Constraints              |
|-------------|---------------|--------------------------|
| `id`        | `bigint`      | PK, auto-increment       |
| `title`     | `string`      | NOT NULL                 |
| `cook_time` | `integer`     | Nullable (minutes)       |
| `prep_time` | `integer`     | Nullable (minutes)       |
| `ingredients` | `text[]`    | PostgreSQL text array    |
| `ratings`   | `integer`     | 1-5 (rounded from source decimal). Displayed as star icons. |
| `cuisine`   | `string`      | Can be empty — stored but not exposed as a filter (mostly empty in source data) |
| `category`  | `string`      |                          |
| `author`    | `string`      |                          |
| `image_url` | `text`        | Decoded/cleaned URL      |
| `created_at`| `datetime`    |                          |
| `updated_at`| `datetime`    |                          |

### Indexes

- **GIN trigram** on `array_to_string(ingredients, ' ')` — powers `ILIKE` ingredient search with index backing via `pg_trgm` extension
- **B-tree** on `cook_time` — for max cook time filter
- **B-tree** on `prep_time` — for max prep time filter
- **B-tree** on `ratings` — for sort by ratings

### Data Seeding

- `recipes-en.json` stored in `db/data/`
- Rake task (`db:seed`) parses JSON in batches
- Decodes HTML entities in image URLs during import
- Uses `insert_all` for batch insert performance
- Validates image URLs start with `https://` during seed (security)
- Do NOT process the JSON file through an AI agent — use Ruby loops/iteration only
- Verify data via small spot checks and automated tests
- **No separate ingredients table** — `text[]` array with trigram GIN index is simpler and performant for this use case. A normalized join table would only matter for ingredient browsing/autocomplete, which is not in scope.

### Future Scalability Notes

Current approach uses `pg_trgm` GIN indexes for `ILIKE` search. For scaling beyond this:

1. **`tsvector`/`tsquery`** — PostgreSQL full-text search with ranking, stemming, and dictionary support
2. **GiST trigram indexes** — for similarity-ranked search (`ORDER BY word <-> 'query'`)
3. **Elasticsearch** — external search engine for advanced relevance tuning, faceting, and very large datasets
4. **Composite GiST** — not directly useful here (better for spatial/range multi-column queries); composite B-tree indexes are more appropriate for our filter columns if needed

## API Design

### Endpoint: `GET /api/v1/recipes`

#### Query Parameters

| Param           | Type    | Description                                      |
|-----------------|---------|--------------------------------------------------|
| `q`             | string  | Comma-separated ingredients (e.g. `chicken, garlic, lemon`) |
| `max_cook_time` | integer | Maximum cook time in minutes                     |
| `max_prep_time` | integer | Maximum prep time in minutes                     |
| `min_match`     | integer | Minimum ingredient matches required (strength)   |
| `sort`          | string  | `relevance` (default), `ratings`, `cook_time`, `prep_time` |
| `order`         | string  | `desc` (default), `asc`                          |
| `page`          | integer | Page number (Pagy pagination)                    |

No `min_cook_time`/`min_prep_time` — users want to cap time, not set minimums.

#### Response Shape

Matches pairings-api convention:

```json
{
  "data": [
    {
      "id": 1,
      "title": "Lemon Garlic Chicken",
      "cook_time": 45,
      "prep_time": 15,
      "ingredients": ["chicken breast", "garlic cloves", "lemon juice"],
      "ratings": 5,
      "cuisine": "",
      "category": "Chicken",
      "author": "Chef123",
      "image_url": "https://...",
      "match_score": 6,
      "matched_terms": ["chicken", "garlic", "lemon"]
    }
  ],
  "meta": {
    "page": 1,
    "pages": 12,
    "count": 285
  }
}
```

#### Sorting with Nulls

All sort columns use `NULLS LAST` in SQL ordering so recipes with missing values sink to the bottom rather than breaking sort order.

## Service Objects

### `RecipeSearchService`

**Purpose:** Orchestrate recipe search — receives raw params, sanitizes input, builds query, returns results.

- Single public method: `call`
- **Private method `sanitize_query`** handles input sanitization inline (splits commas, strips HTML via `Loofah`/Rails built-in, enforces max 10 terms, max 50 chars per term, strips blanks). No separate `QuerySanitizer` class — Rails/Loofah handles HTML sanitization, so the remaining logic is simple enough to live as a private method.
- Builds SQL with weighted scoring: first term in query = highest weight (`N - index`)
- Applies `HAVING SUM(score) >= min_match` when `min_match` is provided
- Applies cook/prep time filters
- Orders by score (relevance) or specified sort column with `NULLS LAST`
- Returns ActiveRecord relation for Pagy to paginate

## React Frontend

### Technology

- React 18+ with TypeScript
- Vite Ruby for bundling and HMR
- Yarn as package manager
- All latest stable versions

### Component Tree

```
App
├── Header (chef hat logo + app title)
├── HeroSection
│   ├── Instructions (explains comma-separated input, order = priority)
│   └── SearchBar (input + search button + clear button)
├── FilterBar
│   ├── MaxCookTime (dropdown or input)
│   ├── MaxPrepTime (dropdown or input)
│   ├── MinMatch (dropdown — "match at least X of my ingredients")
│   └── SortSelect (relevance, ratings, cook time, prep time)
├── ResultsArea
│   ├── LoadingState (skeleton cards)
│   ├── EmptyState ("No recipes found" + suggestion to adjust)
│   └── RecipeCardGrid
│       └── RecipeCard (repeating)
│           ├── Image (lazy-loaded via loading="lazy")
│           ├── Title (matched terms in bold)
│           ├── Ratings
│           ├── Cook/Prep time
│           ├── Category
│           ├── Ingredients list (matched terms in bold)
│           └── "View on AllRecipes" link → new tab
│               (https://www.allrecipes.com/search?q=URL+encoded+title)
└── Pagination (page numbers, prev/next)
```

### Custom Hooks

- **`useRecipeSearch`** — encapsulates fetch, loading/error/data state. No external store needed. Components consume directly. Triggered by explicit user action (search submit / filter change), not by `useEffect` sync.
- **`useDebounce`** — returns stable debounced value for filter changes. Clean implementation, no cascading re-renders.
- **`usePagination`** — page state management, prev/next/goto logic.

### Key Behaviors

- Async fetch on search submit — no page reload
- Debounced filter changes trigger new fetch
- `matched_terms` from API used to bold matching words in title/ingredients
- All inputs sanitized client-side (strip HTML, encode special chars) before sending
- Search bar can be cleared, resetting results
- Loading state shown during search
- Empty state when no results

### Accessibility

- Semantic HTML: `main`, `nav`, `section`, `article` for cards
- `aria-label` on search input and filter controls
- Focus management — results area announced on update
- Full keyboard navigation through search, filters, and results
- Mobile-first responsive layout — single column on small, grid on large

### Styling

- Simple, mobile-friendly — no heavy CSS framework
- Minimal custom CSS or lightweight utility approach
- Chef hat logo
- Matched query terms bolded/emphasised in recipe cards
- No excessive styling effort (per assignment requirements)
- Custom colours centralised in one place (CSS variables)

## Security

### Backend

- **`rack-attack`** — rate limiting at 60 requests/min per IP
- **Input sanitization** — `RecipeSearchService` private method strips HTML (Loofah/Rails built-in), enforces term count/length limits
- **Strong params** — only permit known query parameters
- **Parameterized queries** — ActiveRecord default, prevents SQL injection
- **CSRF** — token passed from Rails to React via meta tag (standard Rails same-origin pattern)
- **Content Security Policy** — configured via Rails CSP headers, `img-src` whitelisted to `imagesvc.meredithcorp.io` and `images.media-allrecipes.com`
- **Image URL validation** — seed task validates URLs start with `https://`; React renders URLs only in `<img src>` (auto-escaped by React, no `dangerouslySetInnerHTML`)
- **Semgrep** — scan before final commit

### Frontend

- Client-side input sanitization before API calls
- No `dangerouslySetInnerHTML` — matched terms bolded via React components, not raw HTML
- External links (`allrecipes.com`) open with `rel="noopener noreferrer"`

## Testing

### Backend (RSpec)

- **Request specs** for `GET /api/v1/recipes`:
  - Pagination (correct meta, page boundaries)
  - Ingredient search (single term, multiple terms, weighted scoring)
  - Filters (max_cook_time, max_prep_time, min_match)
  - Sorting (relevance, ratings, cook_time, prep_time) with null handling
  - Edge cases: empty query, no results, invalid params, too many terms
- **Unit specs** for `RecipeSearchService`: weighted scoring, term matching, null-safe sorting, input sanitization (HTML stripping, term limits, empty strings, special characters)
- **Factory** for `Recipe` using factory_bot
- Response assertions follow `{ data, meta }` convention

### Frontend (Vitest)

- **`useRecipeSearch`** — mock fetch, verify loading/data/error states
- **`RecipeCard`** — renders all fields, bolds matched terms correctly
- **`SearchBar`** — input handling, submit, clear
- **`Pagination`** — correct page numbers, disabled states
- Concise tests, one expectation per test block

## Deployment

### Render

- `render.yaml` — web service (Ruby) + PostgreSQL database
- **Build command:** `bundle install && yarn install && bundle exec rake assets:precompile && bundle exec rake db:migrate`
- **Start command:** `bundle exec puma -C config/puma.rb`
- **Post-deploy:** manually run `bundle exec rake db:seed` via Render shell on first deploy
- **Environment vars:** `DATABASE_URL`, `RAILS_ENV=production`, `RAILS_MASTER_KEY`
- Verify Render's current GitHub auto-deploy works with Rails + Vite Ruby stack

### Private GitHub repo

## Project Structure

```
whats-for-dinner/
├── app/
│   ├── controllers/
│   │   ├── application_controller.rb
│   │   └── api/v1/
│   │       └── recipes_controller.rb
│   ├── models/
│   │   └── recipe.rb
│   ├── services/
│   │   └── recipe_search_service.rb
│   └── views/
│       └── layouts/
│           └── application.html.erb
├── app/frontend/
│   ├── entrypoints/
│   │   └── application.tsx
│   ├── components/
│   │   ├── App.tsx
│   │   ├── Header.tsx
│   │   ├── HeroSection.tsx
│   │   ├── SearchBar.tsx
│   │   ├── FilterBar.tsx
│   │   ├── RecipeCard.tsx
│   │   ├── RecipeCardGrid.tsx
│   │   ├── Pagination.tsx
│   │   ├── LoadingState.tsx
│   │   └── EmptyState.tsx
│   ├── hooks/
│   │   ├── useRecipeSearch.ts
│   │   ├── useDebounce.ts
│   │   └── usePagination.ts
│   ├── types/
│   │   └── recipe.ts
│   ├── utils/
│   │   └── sanitize.ts
│   └── styles/
│       └── app.css
├── db/
│   ├── data/
│   │   └── recipes-en.json
│   └── migrate/
├── spec/
│   ├── requests/api/v1/
│   │   └── recipes_spec.rb
│   ├── services/
│   │   └── recipe_search_service_spec.rb
│   └── factories/
│       └── recipes.rb
├── test/
│   ├── components/
│   │   ├── RecipeCard.test.tsx
│   │   ├── SearchBar.test.tsx
│   │   └── Pagination.test.tsx
│   └── hooks/
│       └── useRecipeSearch.test.ts
├── render.yaml
├── Gemfile
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Gems

- `rails` (8.x) — framework
- `pg` — PostgreSQL adapter
- `pagy` — pagination
- `rack-attack` — rate limiting
- `vite_rails` — Vite integration for React
- `rspec-rails` — testing
- `factory_bot_rails` — test factories

## NPM Packages

- `react`, `react-dom` — UI library
- `typescript` — type safety
- `vitest` — test runner
- `@testing-library/react` — component testing utilities
