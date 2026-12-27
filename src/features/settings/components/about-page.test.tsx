// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { AboutPage } from "@/features/settings/components/about-page"
import { APP_COPYRIGHT, APP_NAME, APP_VERSION } from "@/lib/app-info"
import {
  DEVELOPMENT_DEPENDENCIES,
  RESOURCES,
  RUNTIME_DEPENDENCIES,
} from "@/lib/licenses/catalog"

const mocks = vi.hoisted(() => ({ fetchGithubReleases: vi.fn() }))

vi.mock("@/lib/github/releases", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/github/releases")>()
  return { ...actual, fetchGithubReleases: mocks.fetchGithubReleases }
})

beforeEach(() => {
  mocks.fetchGithubReleases.mockResolvedValue([])
})

describe("AboutPage", () => {
  it("shows app details and collapses license, libraries, and resources into accordions", async () => {
    const user = userEvent.setup()
    const { container } = render(<AboutPage />)

    expect(screen.getByRole("heading", { name: "About" })).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: APP_NAME })).toBeInTheDocument()
    expect(screen.getByText(`v${APP_VERSION}`)).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Release notes" })
    ).toBeInTheDocument()
    expect(await screen.findByText("No releases yet")).toBeInTheDocument()
    expect(screen.getAllByText("MIT").length).toBeGreaterThan(0)
    expect(screen.getAllByText(APP_COPYRIGHT).length).toBeGreaterThan(0)
    expect(
      screen.getByRole("heading", { name: "Licenses & credits" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: /Runtime libraries.*35 direct/ })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: /Development libraries.*20 direct/ })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: /Resources.*14 bundled/ })
    ).toBeInTheDocument()

    expect(
      screen.queryByText(/Permission is hereby granted/)
    ).not.toBeInTheDocument()
    expect(screen.queryByText("@base-ui/react")).not.toBeInTheDocument()
    expect(
      screen.queryByText("TypeScript compiler and language tooling")
    ).not.toBeInTheDocument()
    expect(screen.queryByText("One Night in France")).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /Project license/ }))
    expect(
      await screen.findByText(/Permission is hereby granted/)
    ).toBeInTheDocument()
    expect(screen.getAllByText(APP_COPYRIGHT).length).toBeGreaterThan(0)

    await user.click(screen.getByRole("button", { name: /Runtime libraries/ }))
    expect(await screen.findByText("@base-ui/react")).toBeInTheDocument()
    expect(
      screen.getByText(
        "Accessible, unstyled UI primitives behind the shadcn components"
      )
    ).toBeInTheDocument()
    expect(container.querySelectorAll("tbody tr")).toHaveLength(
      RUNTIME_DEPENDENCIES.length
    )

    await user.click(
      screen.getByRole("button", { name: /Development libraries/ })
    )
    expect(
      await screen.findByText("TypeScript compiler and language tooling")
    ).toBeInTheDocument()
    expect(container.querySelectorAll("tbody tr")).toHaveLength(
      DEVELOPMENT_DEPENDENCIES.length
    )

    await user.click(screen.getByRole("button", { name: /Resources/ }))
    expect(await screen.findByText("One Night in France")).toBeInTheDocument()
    expect(
      screen.getByText("Vite logo from the Iconify logos collection")
    ).toBeInTheDocument()
    expect(
      screen.getByText("Lofi music track by HoliznaCC0 (Rainy Night)")
    ).toBeInTheDocument()
    expect(container.querySelectorAll("tbody tr")).toHaveLength(
      RESOURCES.length
    )
    expect(container.querySelectorAll("a")).toHaveLength(0)
  })
})
