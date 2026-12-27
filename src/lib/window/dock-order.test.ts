import { DOCK_APPS, type AppId } from "@/lib/window/apps"
import {
  DEFAULT_DOCK_ORDER,
  getOrderedDockApps,
  isDefaultDockOrder,
  moveDockApp,
  normalizeDockOrder,
} from "@/lib/window/dock-order"

describe("dock order", () => {
  it("uses the default order containing every dock app", () => {
    expect(DEFAULT_DOCK_ORDER).toEqual([
      "browser",
      "finder",
      "terminal",
      "code",
      "mail",
      "music",
      "library",
    ])
    expect([...DEFAULT_DOCK_ORDER].sort()).toEqual(
      DOCK_APPS.map((app) => app.id).sort()
    )
    expect(normalizeDockOrder(undefined)).toEqual(DEFAULT_DOCK_ORDER)
    expect(normalizeDockOrder("corrupt")).toEqual(DEFAULT_DOCK_ORDER)
  })

  it("drops unknown and duplicate ids and appends missing apps", () => {
    expect(
      normalizeDockOrder([
        "terminal",
        "finder",
        "terminal",
        "settings",
        "missing",
        42,
        null,
      ])
    ).toEqual([
      "terminal",
      "finder",
      "browser",
      "code",
      "library",
      "mail",
      "music",
    ])
  })

  it("moves apps with clamping and returns the same reference for no-ops", () => {
    const order = [...DEFAULT_DOCK_ORDER]
    expect(moveDockApp(order, "finder", 3)).toEqual([
      "browser",
      "terminal",
      "code",
      "finder",
      "mail",
      "music",
      "library",
    ])
    expect(order).toEqual(DEFAULT_DOCK_ORDER)
    expect(moveDockApp(order, "finder", 99)).toEqual([
      "browser",
      "terminal",
      "code",
      "mail",
      "music",
      "library",
      "finder",
    ])
    expect(moveDockApp(order, "finder", -5)).toEqual([
      "finder",
      "browser",
      "terminal",
      "code",
      "mail",
      "music",
      "library",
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
    expect(isDefaultDockOrder([...DEFAULT_DOCK_ORDER, "settings"])).toBe(true)
    expect(isDefaultDockOrder(order)).toBe(false)
  })
})
