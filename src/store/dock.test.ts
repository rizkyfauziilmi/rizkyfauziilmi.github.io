// @vitest-environment jsdom
import type { AppId } from "@/lib/window/apps"
import {
  DEFAULT_DOCK_ORDER,
  DEFAULT_UNPINNED_DOCK_ORDER,
} from "@/lib/window/dock-order"
import {
  DEFAULT_DOCK_PREFERENCES,
  type DockIconSize,
} from "@/lib/window/dock-preferences"
import { useDockStore } from "@/store/dock"

describe("useDockStore", () => {
  beforeEach(() => {
    window.localStorage.clear()
    useDockStore.getState().resetOrder()
    useDockStore.getState().resetPreferences()
  })

  it("starts with default pinned and unpinned orders and updates both lists", () => {
    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)
    expect(useDockStore.getState().unpinnedOrder).toEqual(
      DEFAULT_UNPINNED_DOCK_ORDER
    )

    useDockStore.getState().moveApp("finder", 2)
    expect(useDockStore.getState().order).toEqual([
      "browser",
      "terminal",
      "finder",
      "code",
      "mail",
    ])

    const stableOrder = useDockStore.getState().order
    useDockStore.getState().moveApp("finder", 2)
    useDockStore.getState().moveApp("missing" as AppId, 0)
    useDockStore.getState().moveApp("library", 0)
    expect(useDockStore.getState().order).toBe(stableOrder)

    useDockStore.getState().moveUnpinnedApp("settings", 0)
    expect(useDockStore.getState().unpinnedOrder).toEqual([
      "settings",
      "library",
      "games",
      "music",
      "viewer",
    ])
    const stableUnpinned = useDockStore.getState().unpinnedOrder
    useDockStore.getState().moveUnpinnedApp("settings", 0)
    useDockStore.getState().moveUnpinnedApp("missing" as AppId, 0)
    useDockStore.getState().moveUnpinnedApp("finder", 0)
    useDockStore.getState().moveUnpinnedApp("settings", Number.NaN)
    expect(useDockStore.getState().unpinnedOrder).toBe(stableUnpinned)

    useDockStore
      .getState()
      .setOrder(["terminal", "terminal", "settings" as AppId])
    expect(useDockStore.getState().order).toEqual(["terminal", "settings"])
    expect(useDockStore.getState().unpinnedOrder).toEqual([
      "library",
      "games",
      "music",
      "viewer",
      "finder",
      "browser",
      "code",
      "mail",
    ])

    useDockStore.getState().pinApp("music")
    expect(useDockStore.getState().order).toEqual([
      "terminal",
      "settings",
      "music",
    ])
    expect(useDockStore.getState().unpinnedOrder).not.toContain("music")
    useDockStore.getState().pinApp("music")
    useDockStore.getState().pinApp("missing" as AppId)
    expect(useDockStore.getState().order).toEqual([
      "terminal",
      "settings",
      "music",
    ])

    useDockStore.getState().unpinApp("settings")
    expect(useDockStore.getState().order).toEqual(["terminal", "music"])
    expect(useDockStore.getState().unpinnedOrder).toEqual([
      "settings",
      "library",
      "games",
      "viewer",
      "finder",
      "browser",
      "code",
      "mail",
    ])
    useDockStore.getState().unpinApp("finder")
    expect(useDockStore.getState().order).toEqual(["terminal", "music"])

    useDockStore
      .getState()
      .setDockLayout(
        ["browser", "finder"],
        ["settings", "library", "music", "code", "terminal", "mail"]
      )
    expect(useDockStore.getState().order).toEqual(["browser", "finder"])
    expect(useDockStore.getState().unpinnedOrder).toEqual([
      "settings",
      "library",
      "music",
      "code",
      "terminal",
      "mail",
      "games",
      "viewer",
    ])

    useDockStore.getState().resetOrder()
    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)
    expect(useDockStore.getState().unpinnedOrder).toEqual(
      DEFAULT_UNPINNED_DOCK_ORDER
    )
  })

  it("never pins Viewer through store actions or persisted layouts", async () => {
    const store = useDockStore.getState()
    const initialOrder = store.order
    const initialUnpinned = store.unpinnedOrder
    store.pinApp("viewer", 0)
    expect(useDockStore.getState()).toBe(store)
    expect(useDockStore.getState().order).toBe(initialOrder)
    expect(useDockStore.getState().unpinnedOrder).toBe(initialUnpinned)

    useDockStore.getState().setOrder(["viewer", "finder", "browser"])
    expect(useDockStore.getState().order).toEqual(["finder", "browser"])
    expect(useDockStore.getState().unpinnedOrder).toContain("viewer")

    useDockStore
      .getState()
      .setDockLayout(["viewer", "finder"], ["settings", "viewer", "music"])
    expect(useDockStore.getState().order).toEqual(["finder"])
    expect(useDockStore.getState().unpinnedOrder).toEqual(
      expect.arrayContaining(["settings", "viewer", "music"])
    )
    expect(useDockStore.getState().unpinnedOrder).not.toContain("finder")

    window.localStorage.setItem(
      "dock",
      JSON.stringify({
        state: {
          order: ["viewer", "finder", "browser"],
          unpinnedOrder: [...DEFAULT_UNPINNED_DOCK_ORDER],
        },
        version: 3,
      })
    )
    await useDockStore.persist.rehydrate()
    expect(useDockStore.getState().order).toEqual(["finder", "browser"])
    expect(useDockStore.getState().unpinnedOrder).toContain("viewer")
  })

  it("inserts menu pin and unpin actions at requested positions", () => {
    useDockStore.getState().pinApp("settings", 1)
    expect(useDockStore.getState().order).toEqual([
      "browser",
      "settings",
      "finder",
      "terminal",
      "code",
      "mail",
    ])
    expect(useDockStore.getState().unpinnedOrder).toEqual([
      "library",
      "games",
      "music",
      "viewer",
    ])

    useDockStore.getState().resetOrder()
    useDockStore.getState().unpinApp("finder", 1)
    expect(useDockStore.getState().order).toEqual([
      "browser",
      "terminal",
      "code",
      "mail",
    ])
    expect(useDockStore.getState().unpinnedOrder).toEqual([
      "library",
      "finder",
      "games",
      "music",
      "settings",
      "viewer",
    ])
  })

  it("persists both orders and rehydrates normalized state", async () => {
    useDockStore.getState().moveApp("finder", 2)
    useDockStore.getState().moveUnpinnedApp("settings", 0)
    expect(JSON.parse(window.localStorage.getItem("dock")!)).toEqual({
      state: {
        order: ["browser", "terminal", "finder", "code", "mail"],
        unpinnedOrder: ["settings", "library", "games", "music", "viewer"],
        autoHide: true,
        magnification: true,
        iconSize: "medium",
      },
      version: 3,
    })

    window.localStorage.setItem(
      "dock",
      JSON.stringify({
        state: {
          order: ["music", "finder", "music", "settings", "missing", 7],
          unpinnedOrder: [
            "settings",
            "library",
            "library",
            "finder",
            "missing",
          ],
        },
        version: 2,
      })
    )
    await useDockStore.persist.rehydrate()
    expect(useDockStore.getState().order).toEqual([
      "music",
      "finder",
      "settings",
    ])
    expect(useDockStore.getState().unpinnedOrder).toEqual([
      "library",
      "browser",
      "code",
      "terminal",
      "games",
      "mail",
      "viewer",
    ])

    window.localStorage.setItem(
      "dock",
      JSON.stringify({ state: null, version: 2 })
    )
    await useDockStore.persist.rehydrate()
    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)
    expect(useDockStore.getState().unpinnedOrder).toEqual(
      DEFAULT_UNPINNED_DOCK_ORDER
    )

    window.localStorage.setItem(
      "dock",
      JSON.stringify({ state: { order: "corrupt" }, version: 2 })
    )
    await useDockStore.persist.rehydrate()
    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)
    expect(useDockStore.getState().unpinnedOrder).toEqual(
      DEFAULT_UNPINNED_DOCK_ORDER
    )
  })

  it("migrates version 1 pinned orders and initializes the unpinned order", async () => {
    window.localStorage.setItem(
      "dock",
      JSON.stringify({
        state: { order: DEFAULT_DOCK_ORDER },
        version: 1,
      })
    )
    await useDockStore.persist.rehydrate()
    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)
    expect(useDockStore.getState().unpinnedOrder).toEqual(
      DEFAULT_UNPINNED_DOCK_ORDER
    )

    window.localStorage.setItem(
      "dock",
      JSON.stringify({
        state: { order: ["mail", "browser", "code"] },
        version: 1,
      })
    )
    await useDockStore.persist.rehydrate()
    expect(useDockStore.getState().order).toEqual(["mail", "browser", "code"])
    expect(useDockStore.getState().unpinnedOrder).toEqual([
      "finder",
      "terminal",
      "library",
      "games",
      "music",
      "settings",
      "viewer",
    ])
    expect(useDockStore.getState()).toMatchObject(DEFAULT_DOCK_PREFERENCES)
  })

  it("manages dock preferences independently from app order", async () => {
    useDockStore.getState().moveApp("finder", 2)
    useDockStore.getState().pinApp("settings")
    const order = useDockStore.getState().order
    const unpinnedOrder = useDockStore.getState().unpinnedOrder

    const before = useDockStore.getState()
    useDockStore.getState().setAutoHide(true)
    useDockStore.getState().setMagnification(true)
    useDockStore.getState().setIconSize("medium")
    useDockStore.getState().setIconSize("huge" as DockIconSize)
    expect(useDockStore.getState()).toBe(before)

    useDockStore.getState().setAutoHide(false)
    useDockStore.getState().setMagnification(false)
    useDockStore.getState().setIconSize("large")
    expect(useDockStore.getState()).toMatchObject({
      autoHide: false,
      magnification: false,
      iconSize: "large",
    })
    expect(useDockStore.getState().order).toEqual(order)
    expect(useDockStore.getState().unpinnedOrder).toEqual(unpinnedOrder)
    expect(
      JSON.parse(window.localStorage.getItem("dock")!).state
    ).toMatchObject({
      autoHide: false,
      magnification: false,
      iconSize: "large",
    })

    useDockStore.getState().resetOrder()
    expect(useDockStore.getState()).toMatchObject({
      autoHide: false,
      magnification: false,
      iconSize: "large",
    })

    useDockStore.getState().setAutoHide(false)
    useDockStore.getState().resetPreferences()
    expect(useDockStore.getState()).toMatchObject(DEFAULT_DOCK_PREFERENCES)
    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)
    expect(useDockStore.getState().unpinnedOrder).toEqual(
      DEFAULT_UNPINNED_DOCK_ORDER
    )

    const reset = useDockStore.getState()
    useDockStore.getState().resetPreferences()
    expect(useDockStore.getState()).toBe(reset)
  })

  it("migrates version 2 preferences with defaults and normalizes version 3 data", async () => {
    window.localStorage.setItem(
      "dock",
      JSON.stringify({
        state: {
          order: ["browser", "terminal", "finder", "code", "mail"],
          unpinnedOrder: ["settings", "library", "music"],
        },
        version: 2,
      })
    )
    await useDockStore.persist.rehydrate()
    expect(useDockStore.getState()).toMatchObject({
      order: ["browser", "terminal", "finder", "code", "mail"],
      unpinnedOrder: ["settings", "library", "music", "games", "viewer"],
      ...DEFAULT_DOCK_PREFERENCES,
    })

    window.localStorage.setItem(
      "dock",
      JSON.stringify({
        state: {
          order: DEFAULT_DOCK_ORDER,
          unpinnedOrder: DEFAULT_UNPINNED_DOCK_ORDER,
          autoHide: false,
          magnification: "yes",
          iconSize: "small",
        },
        version: 3,
      })
    )
    await useDockStore.persist.rehydrate()
    expect(useDockStore.getState()).toMatchObject({
      autoHide: false,
      magnification: true,
      iconSize: "small",
    })

    window.localStorage.setItem(
      "dock",
      JSON.stringify({
        state: {
          order: DEFAULT_DOCK_ORDER,
          unpinnedOrder: DEFAULT_UNPINNED_DOCK_ORDER,
          autoHide: true,
          magnification: false,
          iconSize: "large",
        },
        version: 4,
      })
    )
    await useDockStore.persist.rehydrate()
    expect(useDockStore.getState()).toMatchObject({
      autoHide: true,
      magnification: false,
      iconSize: "large",
    })
  })

  it("migrates version 0 orders by unpinning non-default apps in place", async () => {
    window.localStorage.setItem(
      "dock",
      JSON.stringify({
        state: {
          order: [
            "browser",
            "finder",
            "terminal",
            "code",
            "mail",
            "music",
            "library",
          ],
        },
        version: 0,
      })
    )
    await useDockStore.persist.rehydrate()
    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)
    expect(useDockStore.getState().unpinnedOrder).toEqual([
      "music",
      "library",
      "games",
      "settings",
      "viewer",
    ])

    window.localStorage.setItem(
      "dock",
      JSON.stringify({
        state: {
          order: ["mail", "music", "browser", "settings", "library", "code"],
        },
        version: 0,
      })
    )
    await useDockStore.persist.rehydrate()
    expect(useDockStore.getState().order).toEqual(["mail", "browser", "code"])
    expect(useDockStore.getState().unpinnedOrder).toEqual([
      "music",
      "settings",
      "library",
      "finder",
      "terminal",
      "games",
      "viewer",
    ])
  })
})
