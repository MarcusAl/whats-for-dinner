require "json"
require "cgi"

if Recipe.any?
  puts "Recipes already seeded (#{Recipe.count} records). Skipping."
  return
end

puts "Seeding recipes..."

file_path = Rails.root.join("db", "data", "recipes-en.json")
json_data = File.read(file_path)
recipes = JSON.parse(json_data)

batch_size = 5000
total = recipes.size
inserted = 0

recipes.each_slice(batch_size) do |batch|
  records = batch.map do |r|
    image_url = r["image"].to_s
    image_url = CGI.unescapeHTML(image_url)
    # Unwrap Meredith CDN proxy to get the direct image URL
    if image_url.include?("imagesvc.meredithcorp.io") && image_url.include?("url=")
      inner = URI.decode_www_form_component(image_url.split("url=").last)
      image_url = inner if inner.start_with?("https://")
    end
    image_url = nil unless image_url.start_with?("https://")

    rating_value = r["ratings"].to_f.round
    rating_value = [[rating_value, 1].max, 5].min if r["ratings"].present?

    {
      title: r["title"].to_s.strip,
      cook_time: r["cook_time"].present? ? r["cook_time"].to_i : nil,
      prep_time: r["prep_time"].present? ? r["prep_time"].to_i : nil,
      ingredients: (r["ingredients"] || []).join(", "),
      ratings: r["ratings"].present? ? rating_value : nil,
      cuisine: r["cuisine"].to_s,
      category: r["category"].to_s,
      author: r["author"].to_s,
      image_url: image_url,
      created_at: Time.current,
      updated_at: Time.current
    }
  end

  # insert_all skips model validations and callbacks for bulk performance.
  # The source JSON is a trusted, pre-vetted dataset so validation is unnecessary here.
  Recipe.insert_all(records)
  inserted += records.size
  puts "  Inserted #{inserted}/#{total} recipes..."
end

puts "Done! #{Recipe.count} recipes seeded."
