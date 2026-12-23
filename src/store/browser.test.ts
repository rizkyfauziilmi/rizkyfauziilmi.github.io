import { beforeEach, describe, expect, it } from "vitest"

import { KSE_HOME_URL, buildSearchUrl } from "@/lib/browser"
import { useBrowserStore } from "@/store/browser"
import { useSettingsStore } from "@/store/settings"
import { useWindowStore } from "@/store/windows"

function resetStores() {
  useBrowserStore.setState({ sessions: {}, loads: {} })
  useSettingsStore.setState({ wifi: true })
  useWindowStore.setState({
    windows: {},
    focusedId: null,
    topZ: 0,
    bounds: { left: 0, top: 0, width: 1280, height: 720 },
    interaction: null,
    snapPreview: null,
  })
}

function openBrowser() {
  useWindowStore.getState().openWindow("browser")
  const win = Object.values(useWindowStore.getState().windows).at(-1)
  if (!win) throw new Error("browser window not opened")
  return win.id
}

function session(windowId: string) {
  return useBrowserStore.getState().sessions[windowId]
}

describe("browser store", () => {
  beforeEach(resetStores)

  it("creates one home tab when a browser window opens", () => {
    const windowId = openBrowser()
    const created = session(windowId)

    expect(created.activeTabId).toBe("tab-1")
    expect(created.tabs).toEqual([
      {
        id: "tab-1",
        url: KSE_HOME_URL,
        pinned: false,
        history: [KSE_HOME_URL],
        historyIndex: 0,
      },
    ])
    expect(useBrowserStore.getState().ensureSession(windowId)).toBe(created)
  })

  it("adds, selects, and closes tabs with neighbor activation", () => {
    const windowId = openBrowser()
    const store = useBrowserStore.getState()

    store.addTab(windowId)
    store.addTab(windowId)
    expect(session(windowId).tabs.map((tab) => tab.id)).toEqual([
      "tab-1",
      "tab-2",
      "tab-3",
    ])
    expect(session(windowId).activeTabId).toBe("tab-3")

    store.selectTab(windowId, "tab-2")
    expect(session(windowId).activeTabId).toBe("tab-2")

    store.closeTab(windowId, "tab-2")
    expect(session(windowId).tabs.map((tab) => tab.id)).toEqual([
      "tab-1",
      "tab-3",
    ])
    expect(session(windowId).activeTabId).toBe("tab-3")

    store.selectTab(windowId, "tab-1")
    store.closeTab(windowId, "tab-3")
    expect(session(windowId).activeTabId).toBe("tab-1")
  })

  it("keeps the last tab open", () => {
    const windowId = openBrowser()
    useBrowserStore.getState().closeTab(windowId, "tab-1")
    expect(session(windowId).tabs).toHaveLength(1)
    expect(session(windowId).tabs[0].id).toBe("tab-1")
  })

  it("pins tabs to the left and makes pinned tabs unclosable", () => {
    const windowId = openBrowser()
    const store = useBrowserStore.getState()
    store.addTab(windowId)

    store.togglePin(windowId, "tab-2")
    expect(session(windowId).tabs.map((tab) => tab.id)).toEqual([
      "tab-2",
      "tab-1",
    ])
    expect(session(windowId).tabs[0].pinned).toBe(true)

    store.closeTab(windowId, "tab-2")
    expect(session(windowId).tabs.map((tab) => tab.id)).toEqual([
      "tab-2",
      "tab-1",
    ])

    store.togglePin(windowId, "tab-2")
    expect(session(windowId).tabs.map((tab) => tab.id)).toEqual([
      "tab-2",
      "tab-1",
    ])
    expect(session(windowId).tabs[0].pinned).toBe(false)
  })

  it("pushes history and supports back, forward, and truncation", () => {
    const windowId = openBrowser()
    const store = useBrowserStore.getState()
    const searchUrl = buildSearchUrl("nida")
    const siteUrl = "https://nida.kse.com"

    store.navigate(windowId, searchUrl)
    store.navigate(windowId, siteUrl)
    expect(session(windowId).tabs[0]).toMatchObject({
      url: siteUrl,
      history: [KSE_HOME_URL, searchUrl, siteUrl],
      historyIndex: 2,
    })

    store.navigate(windowId, siteUrl)
    expect(session(windowId).tabs[0].history).toHaveLength(3)

    store.goBack(windowId)
    expect(session(windowId).tabs[0]).toMatchObject({
      url: searchUrl,
      historyIndex: 1,
    })

    store.navigate(windowId, "https://terasandi.kse.com")
    expect(session(windowId).tabs[0]).toMatchObject({
      url: "https://terasandi.kse.com",
      history: [KSE_HOME_URL, searchUrl, "https://terasandi.kse.com"],
      historyIndex: 2,
    })

    store.goBack(windowId)
    store.goBack(windowId)
    store.goBack(windowId)
    expect(session(windowId).tabs[0].historyIndex).toBe(0)

    store.goForward(windowId)
    store.goForward(windowId)
    store.goForward(windowId)
    expect(session(windowId).tabs[0].historyIndex).toBe(2)
  })

  it("caps history length", () => {
    const windowId = openBrowser()
    const store = useBrowserStore.getState()
    for (let index = 0; index < 60; index += 1) {
      store.navigate(windowId, `${KSE_HOME_URL}/search?q=${index}`)
    }
    const tab = session(windowId).tabs[0]
    expect(tab.history).toHaveLength(50)
    expect(tab.historyIndex).toBe(49)
    expect(tab.url).toBe(`${KSE_HOME_URL}/search?q=59`)
  })

  it("replaces the current history entry without adding one", () => {
    const windowId = openBrowser()
    const store = useBrowserStore.getState()
    const first = buildSearchUrl("", { themes: ["Web"], stacks: [] })
    const second = buildSearchUrl("", { themes: ["Web"], stacks: ["Docker"] })

    store.navigate(windowId, first)
    store.replace(windowId, second)

    expect(session(windowId).tabs[0]).toMatchObject({
      url: second,
      history: [KSE_HOME_URL, second],
      historyIndex: 1,
    })

    store.goBack(windowId)
    expect(session(windowId).tabs[0]).toMatchObject({
      url: KSE_HOME_URL,
      historyIndex: 0,
    })
  })

  it("removes sessions when a window closes, the app quits, or windows reset", () => {
    const first = openBrowser()
    const second = openBrowser()
    useWindowStore.getState().minimizeWindow(first)
    expect(session(first)).toBeDefined()

    useWindowStore.getState().closeWindow(first)
    expect(session(first)).toBeUndefined()
    expect(session(second)).toBeDefined()

    useWindowStore.getState().quitApp("browser")
    expect(useBrowserStore.getState().sessions).toEqual({})

    openBrowser()
    useWindowStore.getState().resetWindows()
    expect(useBrowserStore.getState().sessions).toEqual({})
  })

  it("snapshots connectivity per tab and refreshes it only on load", () => {
    const windowId = openBrowser()
    const store = useBrowserStore.getState()

    store.addTab(windowId)
    expect(useBrowserStore.getState().loads[windowId]).toEqual({
      "tab-1": { online: true, revision: 0 },
      "tab-2": { online: true, revision: 0 },
    })

    useSettingsStore.setState({ wifi: false })
    store.selectTab(windowId, "tab-1")
    expect(useBrowserStore.getState().loads[windowId]["tab-1"].online).toBe(
      true
    )

    store.selectTab(windowId, "tab-2")
    store.navigate(windowId, buildSearchUrl("nida"))
    expect(useBrowserStore.getState().loads[windowId]["tab-2"].online).toBe(
      false
    )
    expect(useBrowserStore.getState().loads[windowId]["tab-1"].online).toBe(
      true
    )

    store.selectTab(windowId, "tab-1")
    store.reloadActive(windowId)
    expect(useBrowserStore.getState().loads[windowId]["tab-1"]).toMatchObject({
      online: false,
      revision: 1,
    })

    useSettingsStore.setState({ wifi: true })
    store.reloadActive(windowId)
    expect(useBrowserStore.getState().loads[windowId]["tab-1"]).toMatchObject({
      online: true,
      revision: 2,
    })
  })

  it("persists only sessions", () => {
    const windowId = openBrowser()
    const partialize = useBrowserStore.persist.getOptions().partialize
    expect(partialize?.(useBrowserStore.getState())).toEqual({
      sessions: useBrowserStore.getState().sessions,
    })
    expect(session(windowId)).toBeDefined()
  })
})
