// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { ErrorPage } from "@/features/browser/components/pages/error-page"
import { KseSearchPage } from "@/features/browser/components/pages/kse-search-page"
import { EMPTY_SITE_FILTERS } from "@/lib/browser/browser"

vi.mock("motion/react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("motion/react")>()
  return {
    ...actual,
    useReducedMotion: () => true,
  }
})

describe("browser pages with reduced motion", () => {
  it("toggles the offline Snake without height or spin animations", async () => {
    const user = userEvent.setup()
    const { unmount } = render(<ErrorPage kind="offline" />)

    await user.click(screen.getByRole("button", { name: "Feeling bored?" }))
    expect(screen.getByText("KSE Snake")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Hide Snake" }))
    await waitFor(() => {
      expect(screen.queryByText("KSE Snake")).not.toBeInTheDocument()
    })
    unmount()

    render(
      <KseSearchPage
        query="do a barrel roll"
        filters={EMPTY_SITE_FILTERS}
        onHome={vi.fn()}
        onSearch={vi.fn()}
        onFilterChange={vi.fn()}
        onOpenSite={vi.fn()}
      />
    )
    expect(screen.getByText("Consider it rolled.")).toBeInTheDocument()
  })
})
