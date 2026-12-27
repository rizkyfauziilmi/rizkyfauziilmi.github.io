import { KSE_HOME_URL, buildSearchUrl } from "@/lib/browser/browser"
import { useBrowserStore } from "@/store/browser"
import { useSettingsStore } from "@/store/settings"
import { useWindowStore } from "@/store/windows"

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

  it("repairs missing per-tab loads and ignores unknown windows", () => {
    const windowId = openBrowser()
    const store = useBrowserStore.getState()

    store.ensureLoads("missing-window")
    expect(useBrowserStore.getState().loads["missing-window"]).toBeUndefined()

    useBrowserStore.setState({ loads: {} })
    store.ensureLoads(windowId)
    expect(useBrowserStore.getState().loads[windowId]).toEqual({
      "tab-1": { networkId: "kyranet", revision: 0 },
    })

    const before = useBrowserStore.getState().loads
    store.ensureLoads(windowId)
    expect(useBrowserStore.getState().loads).toBe(before)
  })

  it("handles missing sessions, invalid tab ids, and no-op updates", () => {
    const store = useBrowserStore.getState()

    store.closeTab("missing-window", "tab-1")
    store.selectTab("missing-window", "tab-1")
    store.togglePin("missing-window", "tab-1")
    store.navigate("missing-window", "https://nida.kse.com")
    store.replace("missing-window", "https://nida.kse.com")
    store.goBack("missing-window")
    store.goForward("missing-window")
    store.reloadActive("missing-window")
    expect(useBrowserStore.getState().sessions).toEqual({})

    const windowId = openBrowser()
    const sessionBefore = session(windowId)
    store.selectTab(windowId, "missing-tab")
    expect(session(windowId)).toBe(sessionBefore)
    store.selectTab(windowId, "tab-1")
    expect(session(windowId)).toBe(sessionBefore)
    store.closeTab(windowId, "missing-tab")
    expect(session(windowId)).toBe(sessionBefore)
    store.togglePin(windowId, "missing-tab")
    expect(session(windowId)).toBe(sessionBefore)
    store.navigate(windowId, KSE_HOME_URL)
    expect(session(windowId)).toBe(sessionBefore)
    store.replace(windowId, KSE_HOME_URL)
    expect(session(windowId)).toBe(sessionBefore)
    store.goBack(windowId)
    store.goForward(windowId)
    expect(session(windowId)).toBe(sessionBefore)

    useBrowserStore.setState((state) => ({
      sessions: {
        ...state.sessions,
        [windowId]: { tabs: [], activeTabId: "tab-1" },
      },
    }))
    const emptyBefore = session(windowId)
    store.navigate(windowId, "https://nida.kse.com")
    store.replace(windowId, "https://nida.kse.com")
    store.goBack(windowId)
    store.goForward(windowId)
    store.reloadActive(windowId)
    expect(session(windowId)).toBe(emptyBefore)
  })

  it("clears tab loads when closing a tab with no load snapshot", () => {
    const windowId = openBrowser()
    const store = useBrowserStore.getState()
    store.addTab(windowId)
    useBrowserStore.setState({ loads: {} })

    store.closeTab(windowId, "tab-2")
    expect(session(windowId).tabs.map((tab) => tab.id)).toEqual(["tab-1"])
    expect(useBrowserStore.getState().loads).toEqual({})
  })

  it("ignores duplicate page visits and empty or unknown removals", () => {
    const store = useBrowserStore.getState()
    const windowId = openBrowser()
    const url = buildSearchUrl("nida")

    store.markPageVisited(windowId, url)
    const before = useBrowserStore.getState().visitedPages
    store.markPageVisited(windowId, url)
    expect(useBrowserStore.getState().visitedPages).toBe(before)

    store.removeSessions([])
    store.removeSessions(["missing-window"])
    expect(useBrowserStore.getState().visitedPages).toBe(before)
  })

  it("handles custom tab ids and navigation without existing loads", () => {
    const windowId = openBrowser()
    const store = useBrowserStore.getState()
    const current = session(windowId)
    const custom = {
      ...current.tabs[0],
      id: "custom-id",
    }
    useBrowserStore.setState({
      sessions: {
        [windowId]: { tabs: [custom], activeTabId: custom.id },
      },
      loads: {},
    })

    store.addTab(windowId)
    expect(session(windowId).tabs.map((tab) => tab.id)).toEqual([
      "custom-id",
      "tab-1",
    ])
    expect(useBrowserStore.getState().loads[windowId]["tab-1"]).toEqual({
      networkId: "kyranet",
      revision: 0,
    })

    useBrowserStore.setState({ loads: {} })
    store.navigate(windowId, "https://nida.kse.com")
    expect(useBrowserStore.getState().loads[windowId]["tab-1"]).toEqual({
      networkId: "kyranet",
      revision: 1,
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

  it("normalizes malformed persisted tabs on migration", () => {
    const migrate = useBrowserStore.persist.getOptions().migrate
    const migrated = migrate?.(
      {
        sessions: {
          "window-1": {
            tabs: [
              {
                id: "tab-1",
                url: "",
                pinned: "yes",
                history: ["", 3, "https://a.test", "https://b.test"],
                historyIndex: 9,
              },
              { id: "tab-1", url: "https://dupe.test" },
              { nope: true },
            ],
            activeTabId: "missing",
          },
          "window-2": { tabs: [] },
          "window-3": null,
        },
      },
      0
    )

    expect(migrated).toEqual({
      sessions: {
        "window-1": {
          activeTabId: "tab-1",
          tabs: [
            {
              id: "tab-1",
              url: "https://a.test",
              pinned: false,
              history: ["https://a.test", "https://b.test"],
              historyIndex: 1,
            },
            {
              id: "tab-1-2",
              url: "https://dupe.test",
              pinned: false,
              history: ["https://dupe.test"],
              historyIndex: 0,
            },
          ],
        },
      },
    })
  })

  it("handles sparse persisted tabs, active ids, and merge normalization", () => {
    const options = useBrowserStore.persist.getOptions()
    expect(options.migrate?.(null, 0)).toEqual({ sessions: {} })
    const migrated = options.migrate?.(
      {
        sessions: {
          "window-1": {
            tabs: [
              null,
              "bad",
              { id: "", url: "", history: [] },
              { url: "   ", history: [] },
              { id: "custom", url: "https://a.test" },
            ],
            activeTabId: "custom",
          },
          "window-2": { tabs: "nope" },
          "window-3": "bad",
        },
      },
      0
    )
    expect(migrated).toEqual({
      sessions: {
        "window-1": {
          activeTabId: "custom",
          tabs: [
            {
              id: "tab-3",
              url: KSE_HOME_URL,
              pinned: false,
              history: [KSE_HOME_URL],
              historyIndex: 0,
            },
            {
              id: "tab-4",
              url: KSE_HOME_URL,
              pinned: false,
              history: [KSE_HOME_URL],
              historyIndex: 0,
            },
            {
              id: "custom",
              url: "https://a.test",
              pinned: false,
              history: ["https://a.test"],
              historyIndex: 0,
            },
          ],
        },
      },
    })

    expect(options.merge?.(null, useBrowserStore.getState()).sessions).toEqual(
      {}
    )
    const merged = options.merge?.(
      {
        sessions: {
          "window-1": {
            tabs: [{ url: "https://m.test" }],
            activeTabId: "tab-1",
          },
        },
      },
      useBrowserStore.getState()
    )
    expect(merged?.sessions["window-1"]).toEqual({
      activeTabId: "tab-1",
      tabs: [
        {
          id: "tab-1",
          url: "https://m.test",
          pinned: false,
          history: ["https://m.test"],
          historyIndex: 0,
        },
      ],
    })
  })
})
