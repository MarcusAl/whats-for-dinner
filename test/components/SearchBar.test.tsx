import { render, screen, fireEvent } from "@testing-library/react"
import { SearchBar } from "../../app/frontend/components/SearchBar"

const PLACEHOLDER = "e.g. chicken, garlic, lemon"

describe("SearchBar", () => {
  it("renders the input field", () => {
    render(<SearchBar onSearch={vi.fn()} onClear={vi.fn()} />)
    expect(screen.getByPlaceholderText(PLACEHOLDER)).toBeInTheDocument()
  })

  it("calls onSearch with the query on submit", () => {
    const onSearch = vi.fn()
    render(<SearchBar onSearch={onSearch} onClear={vi.fn()} />)

    fireEvent.change(screen.getByPlaceholderText(PLACEHOLDER), {
      target: { value: "chicken, garlic" },
    })
    fireEvent.click(screen.getByText("Search"))

    expect(onSearch).toHaveBeenCalledWith("chicken, garlic")
  })

  it("shows clear button when query is not empty", () => {
    render(<SearchBar onSearch={vi.fn()} onClear={vi.fn()} />)

    fireEvent.change(screen.getByPlaceholderText(PLACEHOLDER), {
      target: { value: "chicken" },
    })

    expect(screen.getByLabelText("Clear search")).toBeInTheDocument()
  })

  it("calls onClear and resets input when clear is clicked", () => {
    const onClear = vi.fn()
    render(<SearchBar onSearch={vi.fn()} onClear={onClear} />)

    fireEvent.change(screen.getByPlaceholderText(PLACEHOLDER), {
      target: { value: "chicken" },
    })
    fireEvent.click(screen.getByLabelText("Clear search"))

    expect(onClear).toHaveBeenCalled()
  })
})
