Rails.application.routes.draw do
  namespace :api do
    namespace :v1 do
      resources :recipes, only: [ :index ]
    end
  end

  get "up" => "rails/health#show", as: :rails_health_check

  root "pages#index"

  # SPA catch-all: forwards non-API paths to the React app so browser
  # refreshes on client-side routes don't return 404.
  # Must be the last route so it doesn't shadow API or health endpoints.
  get "*path", to: "pages#index", constraints: ->(req) { !req.path.start_with?("/api") }
end
