// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { KseSearchPage } from "@/features/browser/components/pages/kse-search-page"
import { EMPTY_SITE_FILTERS } from "@/lib/browser/browser"

function renderSearch(
  overrides: Partial<React.ComponentProps<typeof KseSearchPage>> = {}
) {
  const props: React.ComponentProps<typeof KseSearchPage> = {
    query: "",
    filters: EMPTY_SITE_FILTERS,
    onHome: vi.fn(),
    onSearch: vi.fn(),
    onFilterChange: vi.fn(),
    onOpenSite: vi.fn(),
    ...overrides,
  }
  return {
    props,
    ...render(<KseSearchPage {...props} />),
  }
}

describe("KseSearchPage", () => {
  it("shows indexed results, submits edits, and navigates home and to sites", async () => {
    const user = userEvent.setup()
    const { props } = renderSearch({ query: "nida" })

    expect(screen.getByText("1 page for “nida”")).toBeInTheDocument()
    expect(screen.getByText("nida.kse.com")).toBeInTheDocument()

    const input = screen.getByLabelText("Search KSE")
    await user.type(input, " api")
    fireEvent.submit(input.closest("form")!)
    expect(props.onSearch).toHaveBeenCalledWith("nida api", EMPTY_SITE_FILTERS)

    const results = screen.getAllByRole("button", { name: /Nida/ })
    await user.click(results[0])
    expect(props.onOpenSite).toHaveBeenCalledWith("https://nida.kse.com")

    await user.click(screen.getByRole("button", { name: "Go to KSE home" }))
    expect(props.onHome).toHaveBeenCalledTimes(1)
  })

  it("counts filtered results and clears filters from the toolbar", async () => {
    const user = userEvent.setup()
    const { props, rerender } = renderSearch({
      query: "nida",
      filters: { themes: ["Desktop"], stacks: [] },
    })

    expect(screen.getByText("1 of 1 page for “nida”")).toBeInTheDocument()
    await user.click(
      screen.getAllByRole("button", { name: "Clear filters" })[0]
    )
    expect(props.onFilterChange).toHaveBeenCalledWith(EMPTY_SITE_FILTERS)

    rerender(
      <KseSearchPage
        {...props}
        query=""
        filters={{ themes: ["Web"], stacks: [] }}
      />
    )
    expect(screen.getByText("3 of 6 indexed pages")).toBeInTheDocument()

    rerender(<KseSearchPage {...props} query="" filters={EMPTY_SITE_FILTERS} />)
    expect(screen.getByText("6 pages indexed")).toBeInTheDocument()
  })

  it("shows the no-match filter empty state and clears filters", async () => {
    const user = userEvent.setup()
    const { props } = renderSearch({
      query: "simba",
      filters: { themes: ["Desktop"], stacks: [] },
    })

    expect(screen.getByText("0 of 1 page for “simba”")).toBeInTheDocument()
    expect(
      screen.getByText("No projects match these filters.")
    ).toBeInTheDocument()
    const clearButtons = screen.getAllByRole("button", {
      name: "Clear filters",
    })
    await user.click(clearButtons[clearButtons.length - 1])
    expect(props.onFilterChange).toHaveBeenCalledWith({
      themes: [],
      stacks: [],
    })
  })

  it("shows the empty state with suggestions and barrel roll copy", async () => {
    const user = userEvent.setup()
    const { props, rerender } = renderSearch({ query: "zzzz" })

    expect(screen.getByText("No pages for “zzzz”")).toBeInTheDocument()
    expect(screen.getByText("Nothing indexed for that.")).toBeInTheDocument()
    expect(
      screen.getByText(/KSE only searches pages built for KyraOS/)
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "quran api" }))
    expect(props.onSearch).toHaveBeenCalledWith("quran api", EMPTY_SITE_FILTERS)

    rerender(<KseSearchPage {...props} query="do a barrel roll" />)
    expect(
      screen.getByText("No pages for “do a barrel roll”")
    ).toBeInTheDocument()
    expect(screen.getByText("Consider it rolled.")).toBeInTheDocument()
    expect(
      screen.getByText(
        /No page matched “do a barrel roll”, but the search page did one full turn for you\./
      )
    ).toBeInTheDocument()
    expect(screen.queryByText("Try")).not.toBeInTheDocument()
  })

  it("uses plural page counts for multi-result queries", () => {
    const { props, rerender } = renderSearch({ query: "react" })
    const count = screen.getByRole("status").textContent ?? ""
    const total = Number(/^(\d+) pages? for/.exec(count)?.[1] ?? "0")
    expect(total).toBeGreaterThan(1)

    rerender(
      <KseSearchPage
        {...props}
        query="react"
        filters={{ themes: ["Desktop"], stacks: [] }}
      />
    )
    expect(screen.getByRole("status").textContent).toMatch(
      /^\d+ of \d+ pages for “react”$/
    )
  })
})
