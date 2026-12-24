// @vitest-environment jsdom
import { act, render, screen, within } from "@testing-library/react"

import { BrowserWorkspace } from "@/features/browser/components/shell/browser-app"
import {
  buildSearchUrl,
  KSE_HOME_URL,
  resolveBrowserUrl,
} from "@/lib/browser/browser"
import { useBrowserStore, type BrowserSession } from "@/store/browser"

const WINDOW_ID = "window-1"

function seedSession(url: string, extraTabs: string[] = []): BrowserSession {
  const tabs = [
    {
      id: "tab-1",
      url,
      pinned: false,
      history: [url],
      historyIndex: 0,
    },
    ...extraTabs.map((tabUrl, index) => ({
      id: `tab-${index + 2}`,
      url: tabUrl,
      pinned: index === 0,
      history: [tabUrl],
      historyIndex: 0,
    })),
  ]
  return { tabs, activeTabId: "tab-1" }
}

async function renderBrowser(session: BrowserSession, wifi = true) {
  const visitedUrls = session.tabs.flatMap((tab) => [
    tab.url,
    resolveBrowserUrl(tab.url).url,
  ])
  useBrowserStore.setState((state) => ({
    visitedPages: {
      ...state.visitedPages,
      [WINDOW_ID]: Object.fromEntries(
        visitedUrls.map((url) => [url, true as const])
      ),
    },
  }))

  const result = render(
    <BrowserWorkspace
      windowId={WINDOW_ID}
      session={session}
      networkId={wifi ? "kyranet" : null}
    />
  )
  await act(async () => {})
  return result
}

function expectNoExternalDocument(container: HTMLElement) {
  expect(container.querySelector("iframe")).toBeNull()
  expect(container.querySelector("a")).toBeNull()
}

describe("BrowserWorkspace", () => {
  it("renders the KSE home page with tabs and toolbar", async () => {
    const { container } = await renderBrowser(
      seedSession(KSE_HOME_URL, [buildSearchUrl("nida")])
    )

    expect(screen.getByText("Kyra Search Engine")).toBeInTheDocument()
    expect(container.querySelector('img[src="/kse-logo.png"]')).not.toBeNull()
    expect(screen.getByLabelText("Search KSE")).toBeInTheDocument()
    expect(screen.getByLabelText("Address bar")).toBeInTheDocument()
    expect(screen.getByLabelText("New tab")).toBeInTheDocument()
    expect(container.querySelector('[aria-current="page"]')).not.toBeNull()
    expect(
      screen.getByPlaceholderText("Search Rizky's projects...")
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Search all" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "I'm Feeling Lucky" })
    ).toBeInTheDocument()
    expect(screen.getByText("gambling blocker")).toBeInTheDocument()
    expect(screen.getByText("simba")).toBeInTheDocument()
    expect(screen.getByText("kyraos")).toBeInTheDocument()
    expect(screen.getByText(/Only pages built for/)).toBeInTheDocument()
    expectNoExternalDocument(container)
  })

  it("renders search results for a query", async () => {
    const { container } = await renderBrowser(
      seedSession(buildSearchUrl("nida"))
    )

    expect(screen.getByText("1 page for “nida”")).toBeInTheDocument()
    expect(screen.getByText("nida.kse.com")).toBeInTheDocument()
    expect(screen.getAllByText(/Nida/).length).toBeGreaterThan(0)
    expect(screen.getByText(/Prayer times and reminders/)).toBeInTheDocument()
    expect(screen.getByText("Tauri 2")).toBeInTheDocument()
    expect(screen.getByText("Theme")).toBeInTheDocument()
    expect(screen.getByText("Stack")).toBeInTheDocument()
    expect(
      container.querySelector('[data-slot="combobox-chips"]')
    ).not.toBeNull()
    expect(screen.getByLabelText("Filter by theme")).toBeInTheDocument()
    expect(screen.getByLabelText("Filter by stack")).toBeInTheDocument()
    expect(container.querySelector('[data-slot="badge"]')).not.toBeNull()
    expectNoExternalDocument(container)
  })

  it("renders URL theme and stack filters in the comboboxes", async () => {
    await renderBrowser(
      seedSession(
        "https://www.kse.com/search?theme=web&stack=docker&theme=hacked"
      )
    )

    expect(screen.getByText("2 of 6 indexed pages")).toBeInTheDocument()
    expect(screen.getByText(/Terasandi/)).toBeInTheDocument()
    expect(screen.getAllByText(/SIMBA/).length).toBeGreaterThan(0)
    expect(screen.getByText("Web")).toBeInTheDocument()
    expect(screen.getByText("Docker")).toBeInTheDocument()
    expect(screen.queryByText("Hacked")).not.toBeInTheDocument()
    expect(screen.queryByText("Nida")).not.toBeInTheDocument()
  })

  it("renders all projects for an empty search", async () => {
    const { container } = await renderBrowser(seedSession(buildSearchUrl("")))

    expect(screen.getByText("6 pages indexed")).toBeInTheDocument()
    expect(screen.getByText("nida.kse.com")).toBeInTheDocument()
    expect(screen.getByText("terasandi.kse.com")).toBeInTheDocument()
    expect(screen.getByText("gambling-blocker.kse.com")).toBeInTheDocument()
    expect(screen.getByText("simba.kse.com")).toBeInTheDocument()
    expect(screen.getByText("quran-api.kse.com")).toBeInTheDocument()
    expect(screen.getByText("kyraos.kse.com")).toBeInTheDocument()
    expect(screen.getByText("Theme")).toBeInTheDocument()
    expect(screen.getByText("Stack")).toBeInTheDocument()
    expectNoExternalDocument(container)
  })

  it("renders an empty state for unmatched queries", async () => {
    const { container } = await renderBrowser(
      seedSession(buildSearchUrl("zzzz"))
    )

    expect(screen.getByText("No pages for “zzzz”")).toBeInTheDocument()
    expect(screen.getByText("Nothing indexed for that.")).toBeInTheDocument()
    expectNoExternalDocument(container)
  })

  it("renders the barrel roll empty state", async () => {
    const { container } = await renderBrowser(
      seedSession(buildSearchUrl("do a barrel roll"))
    )

    expect(
      screen.getByText("No pages for “do a barrel roll”")
    ).toBeInTheDocument()
    expect(screen.getByText("Consider it rolled.")).toBeInTheDocument()
    expectNoExternalDocument(container)
  })

  it("renders the offline page with a Snake toggle when no network is connected", async () => {
    const { container } = await renderBrowser(
      seedSession(buildSearchUrl("nida")),
      false
    )

    expect(screen.getByText("KSE network offline")).toBeInTheDocument()
    expect(screen.getByText("No internet connection.")).toBeInTheDocument()
    expect(
      screen.getByText(/Wi-Fi is turned off or no network is connected\./)
    ).toBeInTheDocument()
    expect(screen.getByText("No network connected")).toBeInTheDocument()
    expect(screen.getByText("ERR_INTERNET_DISCONNECTED")).toBeInTheDocument()
    expect(container.querySelector('[data-slot="item"]')).not.toBeNull()
    expect(container.querySelector('[data-slot="item-content"]')).not.toBeNull()
    expect(container.querySelector('[data-slot="item-actions"]')).not.toBeNull()
    expect(screen.getByText("Feeling bored?")).toBeInTheDocument()
    expect(container.querySelector('[aria-expanded="false"]')).not.toBeNull()
    expect(screen.queryByText("KSE Snake")).not.toBeInTheDocument()
    expect(screen.queryByText("Press Start")).not.toBeInTheDocument()
    expect(screen.getByLabelText("Address bar")).toBeInTheDocument()
    expect(screen.queryByText("1 page for “nida”")).not.toBeInTheDocument()
    expect(
      screen.queryByText("Prayer times and reminders")
    ).not.toBeInTheDocument()
    expectNoExternalDocument(container)
  })

  it("treats snake as a regular unmatched search query", async () => {
    const { container } = await renderBrowser(
      seedSession(buildSearchUrl("snake"))
    )

    expect(screen.getByText("No pages for “snake”")).toBeInTheDocument()
    expect(screen.getByText("Nothing indexed for that.")).toBeInTheDocument()
    expect(screen.queryByText("KSE Snake")).not.toBeInTheDocument()
    expect(screen.queryByText("Secret page unlocked")).not.toBeInTheDocument()
    expectNoExternalDocument(container)
  })

  it("renders a project site page loading its README", async () => {
    const { container } = await renderBrowser(
      seedSession("https://terasandi.kse.com")
    )

    expect(screen.getAllByText("Terasandi").length).toBeGreaterThan(0)
    expect(screen.getByText(/Loading Terasandi README/)).toBeInTheDocument()
    expect(screen.getByText("Self-hosted")).toBeInTheDocument()
    expect(screen.getByText("MinIO / S3")).toBeInTheDocument()
    expect(container.querySelector('[data-slot="spinner"]')).not.toBeNull()
    expect(
      screen.getByRole("button", { name: "Open in GitHub" })
    ).toBeInTheDocument()
    expect(screen.queryByText("What it does")).not.toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Back to KSE" })
    ).toBeInTheDocument()
    expectNoExternalDocument(container)
  })

  it("blocks the removed hidden site address", async () => {
    const { container } = await renderBrowser(
      seedSession("https://kyra.kse.com")
    )

    expect(screen.getByText("This address isn't on KSE.")).toBeInTheDocument()
    expect(screen.queryByText("Kyra's Secret Site")).not.toBeInTheDocument()
    expectNoExternalDocument(container)
  })

  it("renders the 404 page for unknown internal paths and internal blocked links", async () => {
    for (const url of [
      "https://www.kse.com/searsch?q=as",
      "https://www.kse.com/blocked?url=https%3A%2F%2Fwww.kse.com%2Fsearsch%3Fq%3Das",
    ]) {
      const { container, unmount } = await renderBrowser(seedSession(url))
      const view = within(container)

      expect(view.getByText("KSE error 404")).toBeInTheDocument()
      expect(view.getByText("Page not found.")).toBeInTheDocument()
      expect(
        view.getByText("https://www.kse.com/searsch?q=as")
      ).toBeInTheDocument()
      expect(
        view.getByRole("button", { name: "Back to KSE" })
      ).toBeInTheDocument()
      expect(
        view.queryByText("This address isn't on KSE.")
      ).not.toBeInTheDocument()
      expect(view.queryByText("KSE Snake")).not.toBeInTheDocument()
      expect(view.queryByText("Feeling bored?")).not.toBeInTheDocument()
      expectNoExternalDocument(container)
      unmount()
    }
  })

  it("renders the blocked page for unknown URLs", async () => {
    const { container } = await renderBrowser(
      seedSession("https://example.com/outside")
    )

    expect(screen.getByText("This address isn't on KSE.")).toBeInTheDocument()
    expect(screen.getByText("https://example.com/outside")).toBeInTheDocument()
    expect(screen.getByText(/never renders iframes/)).toBeInTheDocument()
    expect(
      (screen.getByLabelText("Address bar") as HTMLInputElement).value
    ).toContain("blocked?url=")
    expect(screen.queryByText("KSE Snake")).not.toBeInTheDocument()
    expect(screen.queryByText("Offline arcade")).not.toBeInTheDocument()
    expectNoExternalDocument(container)
  })

  it("renders the blocked page for an external blocked link", async () => {
    const { container } = await renderBrowser(
      seedSession(
        "https://www.kse.com/blocked?url=https%3A%2F%2Fwww.google.com%2F"
      )
    )

    expect(screen.getByText("This address isn't on KSE.")).toBeInTheDocument()
    expect(screen.getByText("https://www.google.com/")).toBeInTheDocument()
    expect(screen.queryByText("Page not found.")).not.toBeInTheDocument()
    expectNoExternalDocument(container)
  })
})
