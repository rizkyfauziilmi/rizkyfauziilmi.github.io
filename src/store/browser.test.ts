import { beforeEach, describe, expect, it } from "vitest"

import { KSE_HOME_URL, buildSearchUrl } from "@/lib/browser/browser"
import { DEFAULT_WIFI_NETWORK_ID } from "@/lib/system/network"
import { useBrowserStore } from "@/store/browser"
import { useSettingsStore } from "@/store/settings"
import { useWindowStore } from "@/store/windows"

function resetStores() {
  useBrowserStore.setState({ sessions: {}, loads: {}, visitedPages: {} })
  useSettingsStore.setState({
    wifi: true,
    wifiNetworkId: DEFAULT_WIFI_NETWORK_ID,
    unlockedWifiIds: [],
  })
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

  it("snapshots the connected network per tab and refreshes it only on load", () => {
    const windowId = openBrowser()
    const store = useBrowserStore.getState()

    store.addTab(windowId)
    expect(useBrowserStore.getState().loads[windowId]).toEqual({
      "tab-1": { networkId: "kyranet", revision: 0 },
      "tab-2": { networkId: "kyranet", revision: 0 },
    })

    useSettingsStore.setState({ wifi: false })
    store.selectTab(windowId, "tab-1")
    expect(useBrowserStore.getState().loads[windowId]["tab-1"].networkId).toBe(
      "kyranet"
    )

    store.selectTab(windowId, "tab-2")
    store.navigate(windowId, buildSearchUrl("nida"))
    expect(useBrowserStore.getState().loads[windowId]["tab-2"].networkId).toBe(
      null
    )
    expect(useBrowserStore.getState().loads[windowId]["tab-1"].networkId).toBe(
      "kyranet"
    )

    store.selectTab(windowId, "tab-1")
    store.reloadActive(windowId)
    expect(useBrowserStore.getState().loads[windowId]["tab-1"]).toMatchObject({
      networkId: null,
      revision: 1,
    })

    useSettingsStore.setState({ wifi: true, wifiNetworkId: "math-lab-5g" })
    store.reloadActive(windowId)
    expect(useBrowserStore.getState().loads[windowId]["tab-1"]).toMatchObject({
      networkId: "math-lab-5g",
      revision: 2,
    })

    useSettingsStore.setState({ wifiNetworkId: "wifi-mantan" })
    store.selectTab(windowId, "tab-2")
    store.reloadActive(windowId)
    expect(useBrowserStore.getState().loads[windowId]["tab-2"]).toMatchObject({
      networkId: "wifi-mantan",
      revision: 2,
    })
  })

  it("caches visited pages per browser window and clears them with the window", () => {
    const first = openBrowser()
    const second = openBrowser()
    const firstUrl = buildSearchUrl("nida")
    const secondUrl = KSE_HOME_URL
    const store = useBrowserStore.getState()

    store.markPageVisited(first, firstUrl)
    store.markPageVisited(second, secondUrl)
    expect(useBrowserStore.getState().visitedPages).toEqual({
      [first]: { [firstUrl]: true },
      [second]: { [secondUrl]: true },
    })

    useSettingsStore.setState({ wifi: true, wifiNetworkId: "wifi-mantan" })
    expect(useBrowserStore.getState().visitedPages[first][firstUrl]).toBe(true)

    useBrowserStore.getState().removeSessions([first])
    expect(useBrowserStore.getState().visitedPages[first]).toBeUndefined()
    expect(useBrowserStore.getState().visitedPages[second][secondUrl]).toBe(
      true
    )

    useBrowserStore.getState().reset()
    expect(useBrowserStore.getState().visitedPages).toEqual({})
  })

  it("keeps at most 200 cached pages per browser window", () => {
    const windowId = openBrowser()
    const firstUrl = "https://www.kse.com/search?q=0"
    for (let index = 0; index < 205; index += 1) {
      useBrowserStore
        .getState()
        .markPageVisited(windowId, `https://www.kse.com/search?q=${index}`)
    }

    const pages = useBrowserStore.getState().visitedPages[windowId]
    expect(Object.keys(pages)).toHaveLength(200)
    expect(pages[firstUrl]).toBeUndefined()
    expect(pages["https://www.kse.com/search?q=204"]).toBe(true)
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
