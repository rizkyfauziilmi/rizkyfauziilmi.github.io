// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { KseSearchForm } from "@/features/browser/components/search/kse-search-form"

describe("KseSearchForm", () => {
  it("submits normalized hero searches and edits controlled values", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const onSubmit = vi.fn()
    render(
      <KseSearchForm
        id="query"
        value="  nida  "
        onChange={onChange}
        onSubmit={onSubmit}
        autoFocus
      />
    )

    const input = screen.getByLabelText("Search KSE")
    expect(input).toHaveAttribute("id", "query")
    expect(input).toHaveAttribute("placeholder", "Search Rizky's projects...")
    expect(input).toHaveFocus()

    await user.type(input, "i")
    expect(onChange).toHaveBeenCalled()
    expect(onChange.mock.calls.at(-1)?.[0]).toBe("  nida  i")

    fireEvent.submit(input.closest("form")!)
    expect(onSubmit).toHaveBeenCalledWith("nida")
  })

  it("supports compact sizing and submit buttons", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const onSubmit = vi.fn()
    render(
      <KseSearchForm
        value=" nida "
        onChange={onChange}
        onSubmit={onSubmit}
        size="compact"
        className="custom"
      />
    )

    const input = screen.getByLabelText("Search KSE")
    expect(input).toHaveAttribute("placeholder", "Search KSE")
    expect(input.closest("form")).toHaveClass("custom")

    await user.click(screen.getByRole("button", { name: "Search" }))
    expect(onSubmit).toHaveBeenCalledWith("nida")
  })
})
