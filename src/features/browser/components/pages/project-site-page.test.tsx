// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { ProjectSitePage } from "@/features/browser/components/pages/project-site-page"
import { buildSearchUrl } from "@/lib/browser/browser"
import { PROJECT_SITES } from "@/lib/browser/projects"

const NIDA = PROJECT_SITES[0]
const TERASANDI = PROJECT_SITES[1]

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe("ProjectSitePage", () => {
  it("loads the README, opens GitHub, filters meta badges, and navigates home", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("# Nida\n\nPrayer companion."))
    )
    const open = vi.spyOn(window, "open").mockImplementation(() => null)
    const user = userEvent.setup()
    const onHome = vi.fn()
    const onNavigate = vi.fn()
    render(
      <ProjectSitePage site={NIDA} onHome={onHome} onNavigate={onNavigate} />
    )

    expect(screen.getByText(/Loading Nida README/)).toBeInTheDocument()
    expect(await screen.findByText("Prayer companion.")).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { level: 1, name: "Nida" })
    ).toBeInTheDocument()
    expect(screen.queryByText(/Loading Nida README/)).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Open in GitHub" }))
    expect(open).toHaveBeenCalledWith(
      "https://github.com/rizkyfauziilmi/nida",
      "_blank",
      "noopener,noreferrer"
    )

    await user.click(
      screen.getAllByRole("button", { name: "Filter by theme Desktop" })[0]
    )
    expect(onNavigate).toHaveBeenCalledWith(
      buildSearchUrl("", { themes: ["Desktop"], stacks: [] })
    )

    await user.click(
      screen.getAllByRole("button", { name: "Filter by stack Tauri 2" })[0]
    )
    expect(onNavigate).toHaveBeenCalledWith(
      buildSearchUrl("", { themes: [], stacks: ["Tauri 2"] })
    )

    await user.click(screen.getByRole("button", { name: "Back to KSE" }))
    expect(onHome).toHaveBeenCalledTimes(1)
  })

  it("falls back to local details when the README is unavailable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("missing", { status: 404 }))
    )
    const user = userEvent.setup()
    const onHome = vi.fn()
    const onNavigate = vi.fn()
    render(
      <ProjectSitePage
        site={TERASANDI}
        onHome={onHome}
        onNavigate={onNavigate}
      />
    )

    expect(await screen.findByText("What it does")).toBeInTheDocument()
    expect(screen.getByText("Self-hosted")).toBeInTheDocument()
    expect(
      screen.queryByText(/Loading Terasandi README/)
    ).not.toBeInTheDocument()

    await user.click(
      screen.getAllByRole("button", { name: "Filter by theme Self-hosted" })[0]
    )
    expect(onNavigate).toHaveBeenCalledWith(
      buildSearchUrl("", { themes: ["Self-hosted"], stacks: [] })
    )
    await user.click(
      screen.getAllByRole("button", { name: "Filter by stack MinIO / S3" })[0]
    )
    expect(onNavigate).toHaveBeenCalledWith(
      buildSearchUrl("", { themes: [], stacks: ["MinIO / S3"] })
    )

    const backButtons = screen.getAllByRole("button", { name: "Back to KSE" })
    await user.click(backButtons[backButtons.length - 1])
    expect(onHome).toHaveBeenCalledTimes(1)
  })

  it("omits GitHub and README requests for sites without a repo", async () => {
    const site = { ...NIDA, repo: undefined }
    const fetchMock = vi.fn()
    vi.stubGlobal("fetch", fetchMock)
    const { container } = render(
      <ProjectSitePage site={site} onHome={vi.fn()} onNavigate={vi.fn()} />
    )

    await waitFor(() => {
      expect(screen.getByText("What it does")).toBeInTheDocument()
    })
    expect(
      screen.queryByRole("button", { name: "Open in GitHub" })
    ).not.toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
    expect(container.textContent).toContain("nida.kse.com")
    expect(container.textContent).not.toContain("· ")
  })
})
