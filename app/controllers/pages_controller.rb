# frozen_string_literal: true

class PagesController < ActionController::Base
  protect_from_forgery with: :exception
  layout "application"

  def index; end
end
