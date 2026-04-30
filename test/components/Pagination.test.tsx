import { render, screen, fireEvent } from "@testing-library/react"
import { Pagination } from "../../app/frontend/components/Pagination"

describe("Pagination", () => {
  it("renders nothing when pages is 1", () => {
    const { container } = render(
      <Pagination page={1} pages={1} count={5} onPageChange={vi.fn()} />
    )
    expect(container.firstChild).toBeNull()
  })

  it("shows page info", () => {
    render(<Pagination page={2} pages={5} count={100} onPageChange={vi.fn()} />)
    expect(screen.getByText("Page 2 of 5")).toBeInTheDocument()
  })

  it("disables Prev on first page", () => {
    render(<Pagination page={1} pages={3} count={55} onPageChange={vi.fn()} />)
    expect(screen.getByLabelText("Previous page")).toBeDisabled()
  })

  it("disables Next on last page", () => {
    render(<Pagination page={3} pages={3} count={55} onPageChange={vi.fn()} />)
    expect(screen.getByLabelText("Next page")).toBeDisabled()
  })

  it("calls onPageChange with next page when Next is clicked", () => {
    const onPageChange = vi.fn()
    render(<Pagination page={1} pages={3} count={55} onPageChange={onPageChange} />)

    fireEvent.click(screen.getByLabelText("Next page"))

    expect(onPageChange).toHaveBeenCalledWith(2)
  })

  it("calls onPageChange with previous page when Prev is clicked", () => {
    const onPageChange = vi.fn()
    render(<Pagination page={2} pages={3} count={55} onPageChange={onPageChange} />)

    fireEvent.click(screen.getByLabelText("Previous page"))

    expect(onPageChange).toHaveBeenCalledWith(1)
  })

  it("shows result count", () => {
    render(<Pagination page={1} pages={3} count={55} onPageChange={vi.fn()} />)
    expect(screen.getByText("55 results")).toBeInTheDocument()
  })
})
