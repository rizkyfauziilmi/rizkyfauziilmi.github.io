// @vitest-environment jsdom
import type { AppId } from "@/lib/window/apps"
import { DEFAULT_DOCK_ORDER } from "@/lib/window/dock-order"
import { useDockStore } from "@/store/dock"

describe("useDockStore", () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it("starts with the default order and moves, normalizes, and resets apps", () => {
    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)

    useDockStore.getState().moveApp("finder", 2)
    expect(useDockStore.getState().order).toEqual([
      "browser",
      "terminal",
      "finder",
      "code",
      "mail",
      "music",
      "library",
    ])

    const stableOrder = useDockStore.getState().order
    useDockStore.getState().moveApp("finder", 2)
    useDockStore.getState().moveApp("missing" as AppId, 0)
    expect(useDockStore.getState().order).toBe(stableOrder)

    useDockStore
      .getState()
      .setOrder(["terminal", "terminal", "settings" as AppId])
    expect(useDockStore.getState().order).toEqual([
      "terminal",
      "finder",
      "browser",
      "code",
      "library",
      "mail",
      "music",
    ])

    useDockStore.getState().resetOrder()
    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)
  })

  it("persists only the order and rehydrates normalized state", async () => {
    useDockStore.getState().moveApp("finder", 2)
    expect(JSON.parse(window.localStorage.getItem("dock")!)).toEqual({
      state: {
        order: [
          "browser",
          "terminal",
          "finder",
          "code",
          "mail",
          "music",
          "library",
        ],
      },
      version: 0,
    })

    window.localStorage.setItem(
      "dock",
      JSON.stringify({
        state: {
          order: ["music", "finder", "music", "settings", "missing", 7],
        },
        version: 0,
      })
    )
    await useDockStore.persist.rehydrate()
    expect(useDockStore.getState().order).toEqual([
      "music",
      "finder",
      "browser",
      "code",
      "terminal",
      "library",
      "mail",
    ])

    window.localStorage.setItem(
      "dock",
      JSON.stringify({ state: null, version: 0 })
    )
    await useDockStore.persist.rehydrate()
    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)

    window.localStorage.setItem(
      "dock",
      JSON.stringify({ state: { order: "corrupt" }, version: 0 })
    )
    await useDockStore.persist.rehydrate()
    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)
  })
})
