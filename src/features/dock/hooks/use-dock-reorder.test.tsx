// @vitest-environment jsdom
import { act, fireEvent, renderHook } from "@testing-library/react"

import { useDockReorder } from "@/features/dock/hooks/use-dock-reorder"
import { DEFAULT_DOCK_ORDER } from "@/lib/window/dock-order"
import { useDockStore } from "@/store/dock"

const movedToEnd = [
  "browser",
  "terminal",
  "code",
  "mail",
  "music",
  "library",
  "finder",
] as const

describe("useDockReorder", () => {
  it("exposes the current apps and persists menu moves and resets", () => {
    const { result } = renderHook(() => useDockReorder())
    expect(result.current.apps.map((app) => app.label)).toEqual([
      "Browser",
      "Finder",
      "Terminal",
      "Code",
      "Mail",
      "Music",
      "Library",
    ])
    expect(result.current.canReset).toBe(false)

    act(() => result.current.moveApp("finder", 2))
    expect(useDockStore.getState().order).toEqual([
      "browser",
      "terminal",
      "finder",
      "code",
      "mail",
      "music",
      "library",
    ])
    expect(result.current.announcement).toBe("Finder moved to position 3 of 7")
    expect(result.current.canReset).toBe(true)

    const stableOrder = useDockStore.getState().order
    act(() => result.current.moveApp("finder", 2))
    expect(useDockStore.getState().order).toBe(stableOrder)
    expect(result.current.announcement).toBe("Finder moved to position 3 of 7")

    act(() => result.current.resetOrder())
    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)
    expect(result.current.announcement).toBe("Dock order reset")
    expect(result.current.canReset).toBe(false)
  })

  it("previews a drag locally, then commits once on drop", () => {
    const { result } = renderHook(() => useDockReorder())

    act(() => result.current.startDrag("finder"))
    expect(result.current.isDragging).toBe(true)
    expect(result.current.draggingAppId).toBe("finder")
    expect(result.current.announcement).toBe("")

    act(() => result.current.updateDrag([...movedToEnd]))
    expect(result.current.appIds).toEqual(movedToEnd)
    expect(result.current.apps.at(-1)?.id).toBe("finder")
    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)

    act(() => result.current.finishDrag("finder"))
    expect(useDockStore.getState().order).toEqual(movedToEnd)
    expect(result.current.isDragging).toBe(false)
    expect(result.current.draggingAppId).toBeNull()
    expect(result.current.announcement).toBe("Finder moved to position 7 of 7")
  })

  it("drops without persisting when the drag does not change the order", () => {
    const { result } = renderHook(() => useDockReorder())

    act(() => result.current.startDrag("browser"))
    act(() => result.current.finishDrag("browser"))

    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)
    expect(result.current.isDragging).toBe(false)
    expect(result.current.announcement).toBe("")
  })

  it("restores the original preview on Escape and ignores other keys", () => {
    const { result } = renderHook(() => useDockReorder())

    act(() => result.current.startDrag("finder"))
    act(() => result.current.updateDrag([...movedToEnd]))
    expect(result.current.appIds).toEqual(movedToEnd)

    fireEvent.keyDown(window, { key: "Tab" })
    expect(result.current.appIds).toEqual(movedToEnd)

    fireEvent.keyDown(window, { key: "Escape" })
    expect(result.current.appIds).toEqual(DEFAULT_DOCK_ORDER)
    expect(result.current.isDragging).toBe(true)

    act(() => result.current.finishDrag("finder"))
    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)
    expect(result.current.announcement).toBe("")
  })

  it("restores the original order when the pointer gesture is cancelled", () => {
    const { result } = renderHook(() => useDockReorder())

    act(() => result.current.startDrag("finder"))
    act(() => result.current.updateDrag([...movedToEnd]))
    act(() => result.current.finishDrag("finder", true))

    expect(useDockStore.getState().order).toEqual(DEFAULT_DOCK_ORDER)
    expect(result.current.isDragging).toBe(false)
    expect(result.current.announcement).toBe("")
  })
})
