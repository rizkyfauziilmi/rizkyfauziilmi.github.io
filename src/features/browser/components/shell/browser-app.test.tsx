import { renderToString } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { BrowserWorkspace } from "@/features/browser/components/shell/browser-app"
import { buildSearchUrl, KSE_HOME_URL } from "@/lib/browser"
import type { BrowserSession } from "@/store/browser"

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

function render(session: BrowserSession, wifi = true) {
  return renderToString(
    <BrowserWorkspace
      windowId={WINDOW_ID}
      session={session}
      networkId={wifi ? "kyranet" : null}
    />
  )
}

function expectNoExternalDocument(html: string) {
  expect(html).not.toContain("<iframe")
  expect(html).not.toContain("<a ")
}

describe("BrowserWorkspace", () => {
  it("renders the KSE home page with tabs and toolbar", () => {
    const html = render(seedSession(KSE_HOME_URL, [buildSearchUrl("nida")]))

    expect(html).toContain("Kyra Search Engine")
    expect(html).toContain('src="/kse-logo.png"')
    expect(html).toContain('aria-label="Search KSE"')
    expect(html).toContain('aria-label="Address bar"')
    expect(html).toContain('aria-label="New tab"')
    expect(html).toContain('aria-current="page"')
    expect(html).toContain("Search Rizky&#x27;s projects...")
    expect(html).toContain("Search all")
    expect(html).toContain("I&#x27;m Feeling Lucky")
    expect(html).toContain("gambling blocker")
    expect(html).toContain("simba")
    expect(html).toContain("kyraos")
    expect(html).toContain("Only pages built for")
    expectNoExternalDocument(html)
  })

  it("renders search results for a query", () => {
    const html = render(seedSession(buildSearchUrl("nida")))

    expect(html).toContain("1 page for “nida”")
    expect(html).toContain("nida.kse.com")
    expect(html).toContain("Nida")
    expect(html).toContain("Prayer times and reminders")
    expect(html).toContain("Tauri 2")
    expect(html).toContain("Theme")
    expect(html).toContain("Stack")
    expect(html).toContain('data-slot="combobox-chips"')
    expect(html).toContain('aria-label="Filter by theme"')
    expect(html).toContain('aria-label="Filter by stack"')
    expect(html).toContain('data-slot="badge"')
    expectNoExternalDocument(html)
  })

  it("renders URL theme and stack filters in the comboboxes", () => {
    const html = render(
      seedSession(
        "https://www.kse.com/search?theme=web&stack=docker&theme=hacked"
      )
    )

    expect(html).toContain("2 of 6 indexed pages")
    expect(html).toContain("Terasandi")
    expect(html).toContain("SIMBA")
    expect(html).toContain("Web")
    expect(html).toContain("Docker")
    expect(html).not.toContain("Hacked")
    expect(html).not.toContain("Nida")
    expectNoExternalDocument(html)
  })

  it("renders all projects for an empty search", () => {
    const html = render(seedSession(buildSearchUrl("")))

    expect(html).toContain("6 pages indexed")
    expect(html).toContain("nida.kse.com")
    expect(html).toContain("terasandi.kse.com")
    expect(html).toContain("gambling-blocker.kse.com")
    expect(html).toContain("simba.kse.com")
    expect(html).toContain("quran-api.kse.com")
    expect(html).toContain("kyraos.kse.com")
    expect(html).toContain("Theme")
    expect(html).toContain("Stack")
    expectNoExternalDocument(html)
  })

  it("renders an empty state for unmatched queries", () => {
    const html = render(seedSession(buildSearchUrl("zzzz")))

    expect(html).toContain("No pages for “zzzz”")
    expect(html).toContain("Nothing indexed for that.")
    expectNoExternalDocument(html)
  })

  it("renders the barrel roll empty state", () => {
    const html = render(seedSession(buildSearchUrl("do a barrel roll")))

    expect(html).toContain("No pages for “do a barrel roll”")
    expect(html).toContain("Consider it rolled.")
    expectNoExternalDocument(html)
  })

  it("renders the offline page when a page loads while no network is connected", () => {
    const html = render(seedSession(buildSearchUrl("nida")), false)

    expect(html).toContain("KSE network offline")
    expect(html).toContain("No internet connection.")
    expect(html).toContain("Wi-Fi is turned off or no network is connected.")
    expect(html).toContain("No network connected")
    expect(html).toContain("ERR_INTERNET_DISCONNECTED")
    expect(html).toContain('aria-label="Address bar"')
    expect(html).not.toContain("1 page for “nida”")
    expect(html).not.toContain("Prayer times and reminders")
    expectNoExternalDocument(html)
  })

  it("shows the offline page for snake when offline", () => {
    const html = render(seedSession(buildSearchUrl("snake")), false)

    expect(html).toContain("KSE network offline")
    expect(html).toContain("No internet connection.")
    expect(html).toContain("ERR_INTERNET_DISCONNECTED")
    expect(html).not.toContain("Secret page unlocked")
    expect(html).not.toContain("KSE Snake")
    expectNoExternalDocument(html)
  })

  it("renders the snake game easter egg for a snake query", () => {
    const html = render(seedSession(buildSearchUrl("snake")))

    expect(html).toContain("Secret page unlocked")
    expect(html).toContain("KSE Snake")
    const text = html.replace(/<!-- -->/g, "")
    expect(text).toContain("Score 0")
    expect(text).toContain("Best 0")
    expect(html).toContain("Press Start or Enter to play.")
    expect(html).toContain("Start")
    expect(html).toContain("Restart")
    expect(html).toContain('aria-label="Move up"')
    expect(html).not.toContain("Nothing indexed for that.")
    expect(html).not.toContain("No pages for")
    expectNoExternalDocument(html)
  })

  it("renders a project site page loading its README", () => {
    const html = render(seedSession("https://terasandi.kse.com"))

    expect(html).toContain("Terasandi")
    expect(html).toContain("Loading Terasandi README")
    expect(html).toContain("Self-hosted")
    expect(html).toContain("MinIO / S3")
    expect(html).toContain('data-slot="spinner"')
    expect(html).toContain("Open in GitHub")
    expect(html).not.toContain("What it does")
    expect(html).toContain("Back to KSE")
    expectNoExternalDocument(html)
  })

  it("blocks the removed hidden site address", () => {
    const html = render(seedSession("https://kyra.kse.com"))

    expect(html).toContain("This address isn&#x27;t on KSE.")
    expect(html).not.toContain("Kyra&#x27;s Secret Site")
    expectNoExternalDocument(html)
  })

  it("renders the 404 page for unknown internal paths and internal blocked links", () => {
    for (const url of [
      "https://www.kse.com/searsch?q=as",
      "https://www.kse.com/blocked?url=https%3A%2F%2Fwww.kse.com%2Fsearsch%3Fq%3Das",
    ]) {
      const html = render(seedSession(url))

      expect(html).toContain("KSE error 404")
      expect(html).toContain("Page not found.")
      expect(html).toContain("https://www.kse.com/searsch?q=as")
      expect(html).toContain("Back to KSE")
      expect(html).not.toContain("This address isn&#x27;t on KSE.")
      expectNoExternalDocument(html)
    }
  })

  it("renders the blocked page for unknown URLs", () => {
    const html = render(seedSession("https://example.com/outside"))

    expect(html).toContain("This address isn&#x27;t on KSE.")
    expect(html).toContain("https://example.com/outside")
    expect(html).toContain("never renders iframes")
    expect(html).toContain("blocked?url=")
    expect(html).not.toContain("secret")
    expectNoExternalDocument(html)
  })

  it("renders the blocked page for an external blocked link", () => {
    const html = render(
      seedSession(
        "https://www.kse.com/blocked?url=https%3A%2F%2Fwww.google.com%2F"
      )
    )

    expect(html).toContain("This address isn&#x27;t on KSE.")
    expect(html).toContain("https://www.google.com/")
    expect(html).not.toContain("Page not found.")
    expectNoExternalDocument(html)
  })
})
