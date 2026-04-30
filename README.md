# What's for Dinner?
<img width="2474" height="1034" alt="Screenshot 2026-04-30 at 20 23 26" src="https://github.com/user-attachments/assets/3ddf2be3-074c-4593-a95a-698b91cb9d5f" />

Search recipes by the ingredients you already have. Results prioritise dishes needing the fewest extra ingredients, so you spend less time shopping and more time cooking.

## User Stories

**Date night:** Sam has chicken, garlic, and lemon in the fridge. They search those ingredients, find a highly-rated lemon chicken recipe, and tap the shopping link to pick up the one missing item on the way home.

**Family meal prep:** Alex checks the pantry, types in rice, beans, and peppers. The app surfaces simple family-sized recipes first, filtering by cook time under 30 minutes to fit around the kids' bedtime.

## Getting Started

```bash
bin/setup            # install deps, create db, seed recipes
bin/dev              # start Rails + Vite dev servers
```

Open `http://localhost:3100` and start searching.

## Tests

```bash
bundle exec rspec    # backend
yarn vitest run      # frontend
```

## Future

Recipe shopping links currently point to external retailers. A natural next step is affiliate links, turning each "buy missing ingredients" click into revenue.

