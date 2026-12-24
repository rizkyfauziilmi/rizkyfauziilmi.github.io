// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { KseHomePage } from "@/features/browser/components/pages/kse-home-page"
import { PROJECT_SITES } from "@/lib/browser/projects"

function renderHome() {
  const props = {
    onSearch: vi.fn(),
    onOpenSite: vi.fn(),
    onLucky: vi.fn(),
  }
  return {
    props,
    ...render(
      <KseHomePage
        onSearch={props.onSearch}
        onOpenSite={props.onOpenSite}
        onLucky={props.onLucky}
      />
    ),
  }
}

describe("KseHomePage", () => {
  it("searches all, submits normalized queries, and uses suggestions", async () => {
    const user = userEvent.setup()
    const { props } = renderHome()

    expect(screen.getByText("Kyra Search Engine")).toBeInTheDocument()
    expect(
      screen.getByText(
        `${PROJECT_SITES.length} public pages · Only pages built for KyraOS are indexed.`
      )
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Search all" }))
    expect(props.onSearch).toHaveBeenNthCalledWith(1, "")

    const input = screen.getByLabelText("Search KSE")
    await user.type(input, "  nida   prayer  ")
    fireEvent.submit(input.closest("form")!)
    expect(props.onSearch).toHaveBeenNthCalledWith(2, "nida prayer")

    await user.click(screen.getByRole("button", { name: "simba" }))
    expect(props.onSearch).toHaveBeenNthCalledWith(3, "simba")
  })

  it("routes I'm Feeling Lucky through empty, matching, and unmatched queries", async () => {
    const user = userEvent.setup()
    const { props } = renderHome()
    const lucky = screen.getByRole("button", { name: "I'm Feeling Lucky" })
    const input = screen.getByLabelText("Search KSE")

    await user.click(lucky)
    expect(props.onLucky).toHaveBeenCalledTimes(1)

    await user.type(input, "quran api")
    await user.click(lucky)
    expect(props.onOpenSite).toHaveBeenCalledWith("https://quran-api.kse.com")

    await user.clear(input)
    await user.type(input, "  zzzz  ")
    await user.click(lucky)
    expect(props.onSearch).toHaveBeenLastCalledWith("zzzz")
  })
})
