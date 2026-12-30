// @vitest-environment jsdom
import { act, fireEvent, renderHook } from "@testing-library/react"

import {
  DOCK_SEPARATOR_VALUE,
  useDockReorder,
} from "@/features/dock/hooks/use-dock-reorder"
import type { AppId } from "@/lib/window/apps"
import {
  DEFAULT_DOCK_ORDER,
  DEFAULT_UNPINNED_DOCK_ORDER,
} from "@/lib/window/dock-order"
import { useDockStore } from "@/store/dock"

const reopenedPinned: AppId[] = [
  "browser",
  "terminal",
  "finder",
  "code",
  "mail",
]

const windowsWith = (...appIds: AppId[]) =>
  Object.fromEntries(
    appIds.map((appId, index) => [`window-${index}`, { appId }])
  )

const withSeparator = (
  pinned: readonly AppId[],
  unpinned: readonly AppId[] = []
) => [...pinned, DOCK_SEPARATOR_VALUE, ...unpinned]

describe("useDockReorder", () => {
  beforeEach(() => {
    window.localStorage.clear()
    useDockStore.getState().resetOrder()
  })

  it("exposes pinned and running unpinned apps, then persists moves, pins, unpins, and resets", () => {
    const { result } = renderHook(() =>
      useDockReorder(windowsWith("music", "settings"))
    )
    expect(result.current.apps.map((app) => app.label)).toEqual([
      "Browser",
      "Finder",
      "Terminal",
      "Code",
      "Mail",
      "Music",
      "Settings",
    ])
    expect(result.current.pinnedCount).toBe(5)
    expect(result.current.canReset).toBe(false)

    act(() => result.current.moveApp("finder", 2))
    expect(useDockStore.getState().order).toEqual(reopenedPinned)
    expect(result.current.announcement).toBe("Finder moved to position 3 of 5")
    expect(result.current.canReset).toBe(true)

    const stableOrder = useDockStore.getState().order
    act(() => result.current.moveApp("finder", 2))
    expect(useDockStore.getState().order).toBe(stableOrder)
    expect(result.current.announcement).toBe("Finder moved to position 3 of 5")

    act(() => result.current.moveUnpinnedApp("settings", 0))
    expect(useDockStore.getState().unpinnedOrder).toEqual([
      "library",
      "games",
      "settings",
      "music",
      "viewer",
    ])
    expect(result.current.apps.map((app) => app.id)).toEqual([
      ...reopenedPinned,
      "settings",
      "music",
    ])
    expect(result.current.announcement).toBe(
      "Settings moved to position 1 of 2"
    )

    act(() => result.current.unpinApp("mail"))
    expect(useDockStore.getState().order).toEqual([
      "browser",
      "terminal",
      "finder",
      "code",
    ])
    expect(useDockStore.getState().unpinnedOrder).toEqual([
      "mail",
      "library",
      "games",
      "settings",
      "music",
      "viewer",
    ])
    expect(result.current.announcement).toBe("Mail unpinned")
    expect(result.current.pinnedCount).toBe(4)

    act(() => result.current.pinApp("settings"))
    expect(useDockStore.getState().order).toEqual([
      "browser",
      "terminal",
      "finder",
      "code",
      "settings",
    ])
    expect(result.current.announcement).toBe(
      "Settings pinned to position 5 of 5"
    )
    expect(result.current.apps.map((app) => app.id)).toEqual([
      "browser",
      "terminal",
      "finder",
      "code",
      "settings",
      "music",
    ])

    act(() => result.current.pinApp("settings"))
    expect(result.current.announcement).toBe(
      "Settings pinned to position 5 of 5"
    )

    act(() => result.current.unpinApp("music"))
    expect(useDockStore.getState().order).toEqual([
      "browser",
      "terminal",
      "finder",
      "code",
      "settings",
    ])
    expect(result.current.announcement).toBe(
      "Settings pinned to position 5 of 5"
    )

    act(() => result.current.resetOrder())
    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)
    expect(useDockStore.getState().unpinnedOrder).toEqual(
      DEFAULT_UNPINNED_DOCK_ORDER
    )
    expect(result.current.announcement).toBe("Dock order reset")
    expect(result.current.canReset).toBe(false)
  })

  it("previews a pinned drag without persisting, then commits it on drop", () => {
    const { result } = renderHook(() => useDockReorder())
    expect(result.current.apps.map((app) => app.label)).toEqual([
      "Browser",
      "Finder",
      "Terminal",
      "Code",
      "Mail",
    ])
    expect(result.current.reorderValues).toEqual(
      withSeparator(DEFAULT_DOCK_ORDER)
    )

    act(() => result.current.startDrag("finder"))
    expect(result.current.isDragging).toBe(true)
    expect(result.current.draggingAppId).toBe("finder")
    expect(result.current.announcement).toBe("")

    act(() => result.current.updateDrag(withSeparator(reopenedPinned)))
    expect(result.current.reorderValues).toEqual(withSeparator(reopenedPinned))
    expect(result.current.pinnedCount).toBe(5)
    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)

    act(() => result.current.finishDrag("finder"))
    expect(useDockStore.getState().order).toEqual(reopenedPinned)
    expect(result.current.isDragging).toBe(false)
    expect(result.current.draggingAppId).toBeNull()
    expect(result.current.announcement).toBe("Finder moved to position 3 of 5")
  })

  it("commits the latest preview even when drag callbacks are stale", () => {
    const { result } = renderHook(() => useDockReorder())
    const dragApi = result.current

    act(() => dragApi.startDrag("finder"))
    act(() =>
      dragApi.updateDrag(
        withSeparator(["browser", "terminal", "code", "mail"], ["finder"])
      )
    )
    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)

    act(() => dragApi.finishDrag("finder"))
    expect(useDockStore.getState().order).toEqual([
      "browser",
      "terminal",
      "code",
      "mail",
    ])
    expect(useDockStore.getState().unpinnedOrder).toContain("finder")
    expect(result.current.announcement).toBe("Finder unpinned")
  })

  it("pins a running unpinned app when dragged left across the separator", () => {
    const { result } = renderHook(() => useDockReorder(windowsWith("settings")))
    expect(result.current.apps.map((app) => app.id)).toEqual([
      ...DEFAULT_DOCK_ORDER,
      "settings",
    ])
    expect(result.current.pinnedCount).toBe(5)

    act(() => result.current.startDrag("settings"))
    act(() =>
      result.current.updateDrag(
        withSeparator([
          "browser",
          "finder",
          "settings",
          "terminal",
          "code",
          "mail",
        ])
      )
    )
    expect(result.current.pinnedCount).toBe(6)
    expect(result.current.apps.map((app) => app.id)).toEqual([
      "browser",
      "finder",
      "settings",
      "terminal",
      "code",
      "mail",
    ])
    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)

    act(() => result.current.finishDrag("settings"))
    expect(useDockStore.getState().order).toEqual([
      "browser",
      "finder",
      "settings",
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
    expect(result.current.announcement).toBe(
      "Settings pinned to position 3 of 6"
    )
  })

  it("prevents Viewer from being pinned by drag while allowing unpinned reordering", () => {
    const { result } = renderHook(() =>
      useDockReorder(windowsWith("settings", "viewer"))
    )
    expect(result.current.unpinnedIds).toEqual(["settings", "viewer"])

    act(() => result.current.startDrag("viewer"))
    act(() =>
      result.current.updateDrag(
        withSeparator(
          ["browser", "viewer", "finder", "terminal", "code", "mail"],
          ["settings"]
        )
      )
    )
    expect(result.current.unpinnedIds).toEqual(["settings", "viewer"])
    expect(result.current.pinnedIds).toEqual(DEFAULT_DOCK_ORDER)

    act(() =>
      result.current.updateDrag(
        withSeparator(DEFAULT_DOCK_ORDER, ["viewer", "settings"])
      )
    )
    expect(result.current.unpinnedIds).toEqual(["viewer", "settings"])

    act(() => result.current.finishDrag("viewer"))
    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)
    expect(useDockStore.getState().unpinnedOrder).toEqual([
      "library",
      "games",
      "music",
      "viewer",
      "settings",
    ])
    expect(result.current.announcement).toBe("Viewer moved to position 1 of 2")
  })

  it("unpins a pinned app dragged right and keeps its running icon in the new order", () => {
    const { result } = renderHook(() =>
      useDockReorder(windowsWith("music", "mail"))
    )
    expect(result.current.apps.map((app) => app.id)).toEqual([
      ...DEFAULT_DOCK_ORDER,
      "music",
    ])

    act(() => result.current.startDrag("mail"))
    act(() =>
      result.current.updateDrag(
        withSeparator(
          ["browser", "finder", "terminal", "code"],
          ["music", "mail"]
        )
      )
    )
    expect(result.current.pinnedCount).toBe(4)
    expect(result.current.apps.map((app) => app.id)).toEqual([
      "browser",
      "finder",
      "terminal",
      "code",
      "music",
      "mail",
    ])

    act(() => result.current.finishDrag("mail"))
    expect(useDockStore.getState().order).toEqual([
      "browser",
      "finder",
      "terminal",
      "code",
    ])
    expect(useDockStore.getState().unpinnedOrder).toEqual([
      "library",
      "games",
      "music",
      "settings",
      "viewer",
      "mail",
    ])
    expect(result.current.announcement).toBe("Mail unpinned")
    expect(result.current.apps.map((app) => app.id)).toEqual([
      "browser",
      "finder",
      "terminal",
      "code",
      "music",
      "mail",
    ])
  })

  it("unpins a pinned app even when there are no running unpinned apps", () => {
    const { result } = renderHook(() => useDockReorder())
    expect(result.current.apps.map((app) => app.id)).toEqual(DEFAULT_DOCK_ORDER)

    act(() => result.current.startDrag("mail"))
    act(() =>
      result.current.updateDrag(
        withSeparator(["browser", "finder", "terminal", "code"], ["mail"])
      )
    )
    expect(result.current.pinnedIds).toEqual([
      "browser",
      "finder",
      "terminal",
      "code",
    ])
    expect(result.current.unpinnedIds).toEqual(["mail"])
    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)

    act(() => result.current.finishDrag("mail"))
    expect(useDockStore.getState().order).toEqual([
      "browser",
      "finder",
      "terminal",
      "code",
    ])
    expect(useDockStore.getState().unpinnedOrder).toContain("mail")
    expect(result.current.announcement).toBe("Mail unpinned")
    expect(result.current.unpinnedIds).toEqual([])
  })

  it("reorders visible unpinned apps and persists the order", () => {
    const { result } = renderHook(() =>
      useDockReorder(windowsWith("music", "settings"))
    )
    expect(result.current.unpinnedIds).toEqual(["music", "settings"])

    act(() => result.current.startDrag("settings"))
    act(() =>
      result.current.updateDrag(
        withSeparator(DEFAULT_DOCK_ORDER, ["settings", "music"])
      )
    )
    expect(result.current.unpinnedIds).toEqual(["settings", "music"])
    expect(useDockStore.getState().unpinnedOrder).toEqual(
      DEFAULT_UNPINNED_DOCK_ORDER
    )

    act(() => result.current.finishDrag("settings"))
    expect(useDockStore.getState().unpinnedOrder).toEqual([
      "library",
      "games",
      "settings",
      "music",
      "viewer",
    ])
    expect(result.current.announcement).toBe(
      "Settings moved to position 1 of 2"
    )
    expect(result.current.unpinnedIds).toEqual(["settings", "music"])
  })

  it("ignores invalid unpinned moves and non-finite targets", () => {
    const { result } = renderHook(() =>
      useDockReorder(windowsWith("music", "settings"))
    )

    act(() => result.current.moveUnpinnedApp("library", 0))
    act(() =>
      result.current.moveUnpinnedApp("settings", Number.POSITIVE_INFINITY)
    )
    act(() => result.current.moveUnpinnedApp("settings", 1))
    expect(useDockStore.getState().unpinnedOrder).toEqual(
      DEFAULT_UNPINNED_DOCK_ORDER
    )
    expect(result.current.announcement).toBe("")

    act(() => result.current.moveUnpinnedApp("settings", 0))
    expect(result.current.announcement).toBe(
      "Settings moved to position 1 of 2"
    )
    const stable = useDockStore.getState().unpinnedOrder
    act(() => result.current.moveUnpinnedApp("settings", 0))
    expect(useDockStore.getState().unpinnedOrder).toBe(stable)
  })

  it("drops without persisting when the drag does not change either order", () => {
    const { result } = renderHook(() => useDockReorder())

    act(() => result.current.startDrag("browser"))
    act(() => result.current.finishDrag("browser"))

    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)
    expect(useDockStore.getState().unpinnedOrder).toEqual(
      DEFAULT_UNPINNED_DOCK_ORDER
    )
    expect(result.current.isDragging).toBe(false)
    expect(result.current.announcement).toBe("")
  })

  it("restores both previews on Escape and ignores later reorder updates", () => {
    const { result } = renderHook(() =>
      useDockReorder(windowsWith("music", "settings"))
    )

    act(() => result.current.startDrag("settings"))
    act(() =>
      result.current.updateDrag(
        withSeparator(DEFAULT_DOCK_ORDER, ["settings", "music"])
      )
    )
    expect(result.current.unpinnedIds).toEqual(["settings", "music"])

    fireEvent.keyDown(window, { key: "Tab" })
    expect(result.current.unpinnedIds).toEqual(["settings", "music"])

    fireEvent.keyDown(window, { key: "Escape" })
    expect(result.current.unpinnedIds).toEqual(["music", "settings"])
    expect(result.current.isDragging).toBe(true)

    act(() =>
      result.current.updateDrag(
        withSeparator(DEFAULT_DOCK_ORDER, ["settings", "music"])
      )
    )
    expect(result.current.unpinnedIds).toEqual(["music", "settings"])

    act(() => result.current.finishDrag("settings"))
    expect(useDockStore.getState().unpinnedOrder).toEqual(
      DEFAULT_UNPINNED_DOCK_ORDER
    )
    expect(result.current.announcement).toBe("")
  })

  it("restores the original order when the pointer gesture is cancelled", () => {
    const { result } = renderHook(() =>
      useDockReorder(windowsWith("music", "settings"))
    )

    act(() => result.current.startDrag("settings"))
    act(() =>
      result.current.updateDrag(
        withSeparator(DEFAULT_DOCK_ORDER, ["settings", "music"])
      )
    )
    act(() => result.current.finishDrag("settings", true))

    expect(useDockStore.getState().unpinnedOrder).toEqual(
      DEFAULT_UNPINNED_DOCK_ORDER
    )
    expect(result.current.isDragging).toBe(false)
    expect(result.current.announcement).toBe("")
    expect(result.current.unpinnedIds).toEqual(["music", "settings"])
  })

  it("ignores malformed reorder updates", () => {
    const { result } = renderHook(() => useDockReorder())
    act(() => result.current.startDrag("finder"))
    const expected = result.current.reorderValues

    act(() => result.current.updateDrag([]))
    act(() =>
      result.current.updateDrag([DOCK_SEPARATOR_VALUE, DOCK_SEPARATOR_VALUE])
    )
    act(() => result.current.updateDrag(["missing", DOCK_SEPARATOR_VALUE]))
    act(() =>
      result.current.updateDrag(["browser", "browser", DOCK_SEPARATOR_VALUE])
    )
    act(() =>
      result.current.updateDrag([DOCK_SEPARATOR_VALUE, "missing", "browser"])
    )
    expect(result.current.reorderValues).toEqual(expected)
  })

  it("ignores drag updates and finishes without a matching active drag", () => {
    const { result } = renderHook(() => useDockReorder())

    act(() => result.current.updateDrag(withSeparator(reopenedPinned)))
    act(() => result.current.finishDrag("finder"))
    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)
    expect(result.current.apps.map((app) => app.id)).toEqual(DEFAULT_DOCK_ORDER)

    act(() => result.current.startDrag("finder"))
    act(() => result.current.finishDrag("browser"))
    expect(result.current.isDragging).toBe(true)
    act(() => result.current.finishDrag("finder"))
  })
})
