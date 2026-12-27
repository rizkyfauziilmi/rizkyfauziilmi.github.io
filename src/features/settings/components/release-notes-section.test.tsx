// @vitest-environment jsdom
import { act, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { ReleaseNotesSection } from "@/features/settings/components/release-notes-section"
import { APP_VERSION } from "@/lib/app-info"
import {
  GITHUB_RELEASES_PAGE_URL,
  type GithubRelease,
} from "@/lib/github/releases"
import { useClockStore } from "@/store/clock"

const mocks = vi.hoisted(() => ({ useGithubReleases: vi.fn() }))

vi.mock("@/features/settings/hooks/use-github-releases", () => ({
  useGithubReleases: mocks.useGithubReleases,
}))

const RELEASES: GithubRelease[] = [
  {
    id: 2,
    tagName: `v${APP_VERSION}`,
    name: `v${APP_VERSION}`,
    body: "## Highlights\n\n- Added release notes\n\n[Details](https://example.com/notes)",
    publishedAt: "2026-12-27T02:38:44Z",
    htmlUrl: "https://github.com/owner/repo/releases/tag/latest",
    prerelease: false,
  },
  {
    id: 1,
    tagName: "v0.61.0-beta.1",
    name: "Preview build",
    body: "",
    publishedAt: null,
    htmlUrl: "https://github.com/owner/repo/releases/tag/beta",
    prerelease: true,
  },
]

const refresh = vi.fn()

beforeEach(() => {
  refresh.mockReset()
  mocks.useGithubReleases.mockReset()
})

describe("ReleaseNotesSection", () => {
  it("shows a loading skeleton and disables refresh while fetching", () => {
    mocks.useGithubReleases.mockReturnValue({
      state: { status: "loading" },
      refresh,
    })
    render(<ReleaseNotesSection />)

    expect(
      screen.getByRole("heading", { name: "Release notes" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("status", { name: "Loading release notes" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Refresh release notes" })
    ).toBeDisabled()
  })

  it("renders releases in an accordion with badges, dates, notes, and links", async () => {
    const user = userEvent.setup()
    mocks.useGithubReleases.mockReturnValue({
      state: { status: "ready", releases: RELEASES },
      refresh,
    })
    render(<ReleaseNotesSection />)

    expect(screen.getByText(`v${APP_VERSION}`)).toBeInTheDocument()
    expect(screen.getByText("Latest")).toBeInTheDocument()
    expect(screen.getByText("Current")).toBeInTheDocument()
    expect(screen.getByText("Pre-release")).toBeInTheDocument()
    expect(screen.getByText("Preview build")).toBeInTheDocument()
    expect(screen.getByText("27 Dec 2026")).toBeInTheDocument()
    act(() => {
      useClockStore.getState().setDateFormat("yyyy-MM-dd")
    })
    expect(screen.getByText("2026-12-27")).toBeInTheDocument()
    expect(
      await screen.findByRole("heading", { name: "Highlights" })
    ).toBeInTheDocument()
    expect(screen.getByText("Added release notes")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /Details/ })).toHaveAttribute(
      "href",
      "https://example.com/notes"
    )

    const latestReleaseLink = screen.getByRole("button", {
      name: /View release on GitHub/,
    })
    expect(latestReleaseLink).toHaveAttribute(
      "href",
      "https://github.com/owner/repo/releases/tag/latest"
    )
    expect(
      screen.getByRole("button", { name: /View all releases on GitHub/ })
    ).toHaveAttribute("href", GITHUB_RELEASES_PAGE_URL)

    expect(
      screen.queryByText("No release notes were provided.")
    ).not.toBeInTheDocument()
    expect(
      screen.queryByText(/No published release matches this build/)
    ).not.toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /v0\.61\.0-beta\.1/ }))
    expect(
      await screen.findByText("No release notes were provided.")
    ).toBeVisible()

    const releaseLinks = screen.getAllByRole("button", {
      name: /View release on GitHub/,
    })
    expect(releaseLinks).toHaveLength(2)
    expect(releaseLinks[1]).toHaveAttribute(
      "href",
      "https://github.com/owner/repo/releases/tag/beta"
    )

    await user.click(
      screen.getByRole("button", { name: "Refresh release notes" })
    )
    expect(refresh).toHaveBeenCalledOnce()
  })

  it("explains when no published release matches the current build", () => {
    mocks.useGithubReleases.mockReturnValue({
      state: {
        status: "ready",
        releases: [
          {
            id: 1,
            tagName: "v0.61.0",
            name: "v0.61.0",
            body: "",
            publishedAt: null,
            htmlUrl: "https://github.com/owner/repo/releases/tag/v0.61.0",
            prerelease: false,
          },
        ],
      },
      refresh,
    })
    render(<ReleaseNotesSection />)

    expect(
      screen.getByText(
        `No published release matches this build (v${APP_VERSION}) yet.`
      )
    ).toBeInTheDocument()
  })

  it("shows an empty state with a refresh action", async () => {
    const user = userEvent.setup()
    mocks.useGithubReleases.mockReturnValue({
      state: { status: "empty" },
      refresh,
    })
    render(<ReleaseNotesSection />)

    expect(screen.getByText("No releases yet")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Refresh" }))
    expect(refresh).toHaveBeenCalledOnce()
  })

  it("shows an error alert with a retry action", async () => {
    const user = userEvent.setup()
    mocks.useGithubReleases.mockReturnValue({
      state: {
        status: "error",
        message: "GitHub rate limit reached. Try again later.",
      },
      refresh,
    })
    render(<ReleaseNotesSection />)

    expect(screen.getByRole("alert")).toHaveTextContent(
      "GitHub rate limit reached. Try again later."
    )
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(refresh).toHaveBeenCalledOnce()
  })
})
