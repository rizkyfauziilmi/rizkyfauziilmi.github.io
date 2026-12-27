// @vitest-environment jsdom
import type { AppId } from "@/lib/window/apps"
import {
  DEFAULT_DOCK_ORDER,
  DEFAULT_UNPINNED_DOCK_ORDER,
} from "@/lib/window/dock-order"
import { useDockStore } from "@/store/dock"

describe("useDockStore", () => {
  beforeEach(() => {
    window.localStorage.clear()
    useDockStore.getState().resetOrder()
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
      "music",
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
      "music",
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
    ])

    useDockStore.getState().resetOrder()
    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)
    expect(useDockStore.getState().unpinnedOrder).toEqual(
      DEFAULT_UNPINNED_DOCK_ORDER
    )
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
    expect(useDockStore.getState().unpinnedOrder).toEqual(["library", "music"])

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
      "music",
      "settings",
    ])
  })

  it("persists both orders and rehydrates normalized state", async () => {
    useDockStore.getState().moveApp("finder", 2)
    useDockStore.getState().moveUnpinnedApp("settings", 0)
    expect(JSON.parse(window.localStorage.getItem("dock")!)).toEqual({
      state: {
        order: ["browser", "terminal", "finder", "code", "mail"],
        unpinnedOrder: ["settings", "library", "music"],
      },
      version: 2,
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
      "mail",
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
      "music",
      "settings",
    ])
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
      "settings",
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
    ])
  })
})
