import { APPS, type AppId } from "@/lib/window/apps"
import {
  DEFAULT_DOCK_ORDER,
  DEFAULT_UNPINNED_DOCK_ORDER,
  getOrderedDockApps,
  isDefaultDockLayout,
  isDefaultDockOrder,
  moveDockApp,
  normalizeDockOrder,
  normalizeUnpinnedDockOrder,
} from "@/lib/window/dock-order"

describe("dock order", () => {
  it("uses the default pinned order containing every default-pinned app", () => {
    expect(DEFAULT_DOCK_ORDER).toEqual([
      "browser",
      "finder",
      "terminal",
      "code",
      "mail",
    ])
    expect([...DEFAULT_DOCK_ORDER].sort()).toEqual(
      APPS.filter((app) => app.pinToDock)
        .map((app) => app.id)
        .sort()
    )
    expect(normalizeDockOrder(undefined)).toEqual(DEFAULT_DOCK_ORDER)
    expect(normalizeDockOrder("corrupt")).toEqual(DEFAULT_DOCK_ORDER)
  })

  it("drops unknown, duplicate, and non-pinnable ids without appending missing apps", () => {
    expect(
      normalizeDockOrder([
        "terminal",
        "finder",
        "viewer",
        "terminal",
        "settings",
        "missing",
        42,
        null,
      ])
    ).toEqual(["terminal", "finder", "settings"])
    expect(normalizeDockOrder([])).toEqual([])
    expect(normalizeDockOrder(["viewer"])).toEqual([])
  })

  it("normalizes unpinned apps as the catalog complement of pinned apps", () => {
    expect(DEFAULT_UNPINNED_DOCK_ORDER).toEqual([
      "library",
      "games",
      "music",
      "settings",
      "viewer",
    ])
    expect(normalizeUnpinnedDockOrder(undefined, DEFAULT_DOCK_ORDER)).toEqual(
      DEFAULT_UNPINNED_DOCK_ORDER
    )
    expect(
      normalizeUnpinnedDockOrder(
        ["settings", "settings", "finder", "music", "missing", 7],
        DEFAULT_DOCK_ORDER
      )
    ).toEqual(["settings", "music", "library", "games", "viewer"])
    expect(normalizeUnpinnedDockOrder([], undefined)).toEqual(
      DEFAULT_UNPINNED_DOCK_ORDER
    )
    expect(normalizeUnpinnedDockOrder([], ["viewer", "finder"])).toEqual([
      "browser",
      "code",
      "terminal",
      "library",
      "games",
      "mail",
      "music",
      "settings",
      "viewer",
    ])
  })

  it("detects whether both dock sections match their defaults", () => {
    expect(
      isDefaultDockLayout(DEFAULT_DOCK_ORDER, DEFAULT_UNPINNED_DOCK_ORDER)
    ).toBe(true)
    expect(
      isDefaultDockLayout(DEFAULT_DOCK_ORDER, ["music", "library", "settings"])
    ).toBe(false)
    expect(
      isDefaultDockLayout(["finder", "browser"], DEFAULT_UNPINNED_DOCK_ORDER)
    ).toBe(false)
  })

  it("moves apps with clamping and returns the same reference for no-ops", () => {
    const order = [...DEFAULT_DOCK_ORDER]
    expect(moveDockApp(order, "finder", 3)).toEqual([
      "browser",
      "terminal",
      "code",
      "finder",
      "mail",
    ])
    expect(order).toEqual(DEFAULT_DOCK_ORDER)
    expect(moveDockApp(order, "finder", 99)).toEqual([
      "browser",
      "terminal",
      "code",
      "mail",
      "finder",
    ])
    expect(moveDockApp(order, "finder", -5)).toEqual([
      "finder",
      "browser",
      "terminal",
      "code",
      "mail",
    ])
    expect(moveDockApp(order, "finder", 1.9)).toBe(order)
    expect(moveDockApp(order, "browser", 0)).toBe(order)
    expect(moveDockApp(order, "missing" as AppId, 2)).toBe(order)
    expect(moveDockApp(order, "finder", Number.NaN)).toBe(order)
  })

  it("returns ordered app definitions and detects the default order", () => {
    const order: AppId[] = [
      "music",
      "terminal",
      "finder",
      "browser",
      "code",
      "library",
      "mail",
    ]
    expect(getOrderedDockApps(order).map((app) => app.label)).toEqual([
      "Music",
      "Terminal",
      "Finder",
      "Browser",
      "Code",
      "Library",
      "Mail",
    ])
    expect(isDefaultDockOrder(DEFAULT_DOCK_ORDER)).toBe(true)
    expect(isDefaultDockOrder([...DEFAULT_DOCK_ORDER, "settings"])).toBe(false)
    expect(isDefaultDockOrder([...DEFAULT_DOCK_ORDER, "browser"])).toBe(true)
    expect(isDefaultDockOrder(order)).toBe(false)
  })
})
