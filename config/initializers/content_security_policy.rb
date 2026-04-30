Rails.application.configure do
  config.content_security_policy do |policy|
    policy.default_src :self
    policy.script_src :self
    policy.style_src :self, :unsafe_inline
    policy.img_src :self, :data, "https://imagesvc.meredithcorp.io", "https://images.media-allrecipes.com", "https://static.onecms.io", "https://www.allrecipes.com"
    policy.connect_src :self

    if Rails.env.development?
      policy.script_src :self, :unsafe_inline
      policy.connect_src :self, "ws://localhost:*", "http://localhost:*"
    end
  end
end
