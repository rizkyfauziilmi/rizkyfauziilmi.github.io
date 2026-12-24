// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { BrowserTabStrip } from "@/features/browser/components/shell/browser-tab-strip"
import { buildSearchUrl, KSE_HOME_URL } from "@/lib/browser/browser"
import { useBrowserStore, type BrowserSession } from "@/store/browser"

const WINDOW_ID = "window-1"

const SESSION: BrowserSession = {
  tabs: [
    {
      id: "tab-1",
      url: KSE_HOME_URL,
      pinned: false,
      history: [KSE_HOME_URL],
      historyIndex: 0,
    },
    {
      id: "tab-2",
      url: buildSearchUrl("nida"),
      pinned: false,
      history: [buildSearchUrl("nida")],
      historyIndex: 0,
    },
    {
      id: "tab-3",
      url: "https://nida.kse.com",
      pinned: false,
      history: ["https://nida.kse.com"],
      historyIndex: 0,
    },
    {
      id: "tab-4",
      url: "https://example.com",
      pinned: false,
      history: ["https://example.com"],
      historyIndex: 0,
    },
    {
      id: "tab-5",
      url: "https://www.kse.com/missing",
      pinned: false,
      history: ["https://www.kse.com/missing"],
      historyIndex: 0,
    },
  ],
  activeTabId: "tab-1",
}

function renderStrip(session = SESSION) {
  useBrowserStore.setState({
    sessions: { [WINDOW_ID]: session },
    loads: {
      [WINDOW_ID]: Object.fromEntries(
        session.tabs.map((tab) => [
          tab.id,
          { networkId: "kyranet", revision: 0 },
        ])
      ),
    },
    visitedPages: {},
  })
  const result = render(
    <BrowserTabStrip windowId={WINDOW_ID} session={session} />
  )
  return {
    ...result,
    rerenderWith: (next: BrowserSession) =>
      result.rerender(<BrowserTabStrip windowId={WINDOW_ID} session={next} />),
  }
}

describe("BrowserTabStrip", () => {
  it("renders each page icon and marks the active tab", async () => {
    const user = userEvent.setup()
    const { container, rerenderWith } = renderStrip()

    expect(
      screen.getByRole("button", { name: "KSE — Kyra Search Engine" })
    ).toHaveAttribute("aria-current", "page")
    expect(
      screen.getByRole("button", { name: "nida — KSE" })
    ).not.toHaveAttribute("aria-current")
    expect(screen.getByRole("button", { name: "Nida" })).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Blocked — KSE" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Page not found — KSE" })
    ).toBeInTheDocument()
    expect(container.querySelector(".lucide-house")).not.toBeNull()
    expect(container.querySelector(".lucide-search")).not.toBeNull()
    expect(container.querySelector(".lucide-shield-off")).not.toBeNull()
    expect(container.querySelector(".lucide-file-question")).not.toBeNull()

    await user.click(screen.getByRole("button", { name: "nida — KSE" }))
    expect(useBrowserStore.getState().sessions[WINDOW_ID].activeTabId).toBe(
      "tab-2"
    )

    const updated = useBrowserStore.getState().sessions[WINDOW_ID]
    rerenderWith(updated)
    expect(screen.getByRole("button", { name: "nida — KSE" })).toHaveAttribute(
      "aria-current",
      "page"
    )
  })

  it("pins, unpins, closes tabs, and opens new tabs", async () => {
    const user = userEvent.setup()
    const { rerenderWith } = renderStrip()

    await user.click(screen.getByRole("button", { name: "Pin nida — KSE" }))
    let updated = useBrowserStore.getState().sessions[WINDOW_ID]
    expect(updated.tabs[0].id).toBe("tab-2")
    expect(updated.tabs[0].pinned).toBe(true)
    rerenderWith(updated)

    expect(
      screen.getByRole("button", { name: "Unpin nida — KSE" })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Close nida — KSE" })
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "nida — KSE" })
    ).toHaveTextContent("")

    await user.click(screen.getByRole("button", { name: "Unpin nida — KSE" }))
    updated = useBrowserStore.getState().sessions[WINDOW_ID]
    expect(updated.tabs.find((tab) => tab.id === "tab-2")?.pinned).toBe(false)
    rerenderWith(updated)

    await user.click(screen.getByRole("button", { name: "Close Nida" }))
    updated = useBrowserStore.getState().sessions[WINDOW_ID]
    expect(updated.tabs.map((tab) => tab.id)).not.toContain("tab-3")
    rerenderWith(updated)

    await user.click(screen.getByRole("button", { name: "New tab" }))
    updated = useBrowserStore.getState().sessions[WINDOW_ID]
    expect(updated.tabs.at(-1)?.id).toBe("tab-6")
    expect(updated.activeTabId).toBe("tab-6")
  })
})
