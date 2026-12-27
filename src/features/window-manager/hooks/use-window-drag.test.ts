// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react"
import type {
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
} from "react"

import { useWindowDrag } from "@/features/window-manager/hooks/use-window-drag"
import type { WindowMotion } from "@/features/window-manager/hooks/use-window-motion"
import type { AppId } from "@/lib/window/apps"
import { useWindowStore } from "@/store/windows"

function openWindow(appId: AppId = "library") {
  useWindowStore.getState().openWindow(appId)
  return Object.values(useWindowStore.getState().windows).at(-1)!
}

function createMotion(initial = { x: 400, y: 300 }) {
  const position = { ...initial }
  const motion = {
    x: {
      get: () => position.x,
      set: vi.fn(),
      stop: vi.fn(),
    },
    y: {
      get: () => position.y,
      set: vi.fn(),
      stop: vi.fn(),
    },
    width: { set: vi.fn(), stop: vi.fn() },
    height: { set: vi.fn(), stop: vi.fn() },
  } as unknown as WindowMotion
  return { motion, position }
}

function stubAnimationFrames() {
  let nextId = 0
  const frames = new Map<number, FrameRequestCallback>()
  const requestAnimationFrame = vi.fn((callback: FrameRequestCallback) => {
    frames.set(++nextId, callback)
    return nextId
  })
  const cancelAnimationFrame = vi.fn((id: number) => {
    frames.delete(id)
  })
  vi.stubGlobal("requestAnimationFrame", requestAnimationFrame)
  vi.stubGlobal("cancelAnimationFrame", cancelAnimationFrame)
  return {
    requestAnimationFrame,
    cancelAnimationFrame,
    frameCount: () => frames.size,
    flush() {
      const pending = [...frames.values()]
      frames.clear()
      for (const callback of pending) callback(16)
    },
  }
}

function createPointerHandle() {
  const captured = new Set<number>()
  return {
    setPointerCapture: vi.fn((pointerId: number) => {
      captured.add(pointerId)
    }),
    hasPointerCapture: vi.fn((pointerId: number) => captured.has(pointerId)),
    releasePointerCapture: vi.fn((pointerId: number) => {
      captured.delete(pointerId)
    }),
  }
}

function pointerPress(
  options: {
    button?: number
    clientX?: number
    clientY?: number
    target?: HTMLElement
  } = {}
) {
  const clientX = options.clientX ?? 100
  const clientY = options.clientY ?? 20
  return {
    button: options.button ?? 0,
    clientX,
    clientY,
    target: options.target ?? document.createElement("div"),
    currentTarget: createPointerHandle(),
    nativeEvent: new PointerEvent("pointerdown", {
      pointerId: 1,
      clientX,
      clientY,
    }),
  } as unknown as ReactPointerEvent<HTMLDivElement>
}

function doubleClick(target: HTMLElement = document.createElement("div")) {
  return { target } as unknown as ReactMouseEvent<HTMLDivElement>
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe("useWindowDrag", () => {
  it("focuses on title press and ignores non-primary presses and controls", () => {
    const first = openWindow("library")
    openWindow("browser")
    const { motion } = createMotion()
    const { result } = renderHook(() => useWindowDrag(first, motion))
    const target = document.createElement("div")

    act(() => {
      result.current.handleTitlePointerDown(pointerPress({ button: 2, target }))
    })
    expect(useWindowStore.getState().focusedId).not.toBe(first.id)

    const control = document.createElement("button")
    control.setAttribute("data-window-control", "")
    const icon = document.createElement("span")
    control.append(icon)
    act(() => {
      result.current.handleTitlePointerDown(pointerPress({ target: icon }))
      result.current.handleTitleDoubleClick(doubleClick(icon))
    })
    expect(useWindowStore.getState().focusedId).not.toBe(first.id)

    act(() => {
      result.current.handleTitlePointerDown(pointerPress({ target }))
    })
    expect(useWindowStore.getState().focusedId).toBe(first.id)
    expect(useWindowStore.getState().windows[first.id].maximized).toBe(false)
  })

  it("toggles maximize on title double-click unless a drag moved the title", () => {
    const win = openWindow()
    const { motion } = createMotion()
    const { result } = renderHook(() => useWindowDrag(win, motion))

    act(() => {
      result.current.handleDragStart()
    })
    expect(useWindowStore.getState().interaction).toEqual({
      id: win.id,
      cursor: "grabbing",
    })

    act(() => {
      result.current.handleTitleDoubleClick(doubleClick())
    })
    expect(useWindowStore.getState().windows[win.id].maximized).toBe(false)

    act(() => {
      result.current.handleTitleDoubleClick(doubleClick())
    })
    expect(useWindowStore.getState().windows[win.id].maximized).toBe(true)
  })

  it("handles manual double-press on maximized title bars and suppresses dblclick", () => {
    let now = 1_000
    vi.spyOn(Date, "now").mockImplementation(() => now)
    const win = openWindow()
    useWindowStore.getState().toggleMaximize(win.id)
    const maximized = useWindowStore.getState().windows[win.id]
    const { motion } = createMotion()
    const { result } = renderHook(() => useWindowDrag(maximized, motion))
    const target = document.createElement("div")

    act(() => {
      result.current.handleTitlePointerDown(pointerPress({ target }))
    })
    act(() => {
      window.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1 }))
    })
    expect(useWindowStore.getState().windows[win.id].maximized).toBe(true)

    now += 100
    act(() => {
      result.current.handleTitlePointerDown(
        pointerPress({ target, clientX: 102, clientY: 22 })
      )
    })
    act(() => {
      window.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1 }))
    })
    expect(useWindowStore.getState().windows[win.id].maximized).toBe(false)

    act(() => {
      result.current.handleTitleDoubleClick(doubleClick(target))
    })
    expect(useWindowStore.getState().windows[win.id].maximized).toBe(false)

    act(() => {
      result.current.handleTitleDoubleClick(doubleClick(target))
    })
    expect(useWindowStore.getState().windows[win.id].maximized).toBe(true)
  })

  it("clears double-press suppression after its timeout", () => {
    vi.useFakeTimers()
    try {
      let now = 1_000
      vi.spyOn(Date, "now").mockImplementation(() => now)
      const win = openWindow()
      useWindowStore.getState().toggleMaximize(win.id)
      const maximized = useWindowStore.getState().windows[win.id]
      const { motion } = createMotion()
      const { result } = renderHook(() => useWindowDrag(maximized, motion))
      const target = document.createElement("div")

      act(() => {
        result.current.handleTitlePointerDown(pointerPress({ target }))
      })
      act(() => {
        window.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1 }))
      })
      now += 100
      act(() => {
        result.current.handleTitlePointerDown(pointerPress({ target }))
      })
      act(() => {
        window.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1 }))
      })
      expect(useWindowStore.getState().windows[win.id].maximized).toBe(false)

      act(() => {
        vi.advanceTimersByTime(500)
        result.current.handleTitleDoubleClick(doubleClick(target))
      })
      expect(useWindowStore.getState().windows[win.id].maximized).toBe(true)
    } finally {
      vi.useRealTimers()
    }
  })

  it("restores snapped windows into a drag from the title bar", () => {
    const win = openWindow()
    useWindowStore.getState().snapWindow(win.id, "left")
    const snapped = useWindowStore.getState().windows[win.id]
    const { motion } = createMotion()
    const { result } = renderHook(() => useWindowDrag(snapped, motion))
    const target = document.createElement("div")

    act(() => {
      result.current.handleTitlePointerDown(pointerPress({ target }))
    })
    act(() => {
      window.dispatchEvent(
        new PointerEvent("pointermove", {
          pointerId: 1,
          clientX: 140,
          clientY: 60,
        })
      )
    })

    expect(useWindowStore.getState().windows[win.id].snapped).toBeNull()
    expect(useWindowStore.getState().windows[win.id].maximized).toBe(false)
  })

  it("handles rapid second presses on snapped and floating title bars", () => {
    let now = 2_000
    vi.spyOn(Date, "now").mockImplementation(() => now)
    const win = openWindow()
    useWindowStore.getState().snapWindow(win.id, "left")
    const snapped = useWindowStore.getState().windows[win.id]
    const { motion } = createMotion()
    const { result } = renderHook(() => useWindowDrag(snapped, motion))
    const target = document.createElement("div")

    act(() => {
      result.current.handleTitlePointerDown(pointerPress({ target }))
    })
    act(() => {
      window.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1 }))
    })
    now += 100
    act(() => {
      result.current.handleTitlePointerDown(
        pointerPress({ target, clientX: 102, clientY: 22 })
      )
    })
    act(() => {
      window.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1 }))
    })

    const floating = openWindow("browser")
    const floatingHook = renderHook(() => useWindowDrag(floating, motion))
    now = 3_000
    act(() => {
      floatingHook.result.current.handleTitlePointerDown(
        pointerPress({ target })
      )
    })
    now += 100
    act(() => {
      floatingHook.result.current.handleTitlePointerDown(
        pointerPress({ target, clientX: 102, clientY: 22 })
      )
    })
    expect(useWindowStore.getState().windows[floating.id].maximized).toBe(false)
  })

  it("clears the snap preview when a drag frame lands away from edges", () => {
    const raf = stubAnimationFrames()
    const win = openWindow()
    const { motion } = createMotion({ x: 400, y: 300 })
    const { result } = renderHook(() => useWindowDrag(win, motion))

    act(() => {
      result.current.handleDrag({ x: 700, y: 400 })
      raf.flush()
    })

    expect(useWindowStore.getState().snapPreview).toBeNull()
  })

  it("coalesces drag updates, previews snap zones, and snaps on release", () => {
    const raf = stubAnimationFrames()
    const win = openWindow()
    const { motion, position } = createMotion({ x: 420, y: 310 })
    const { result } = renderHook(() => useWindowDrag(win, motion))

    act(() => {
      result.current.handleDrag({ x: 500, y: 300 })
      result.current.handleDrag({ x: 2, y: 300 })
    })
    expect(raf.requestAnimationFrame).toHaveBeenCalledTimes(1)
    expect(useWindowStore.getState().windows[win.id].x).toBe(win.x)

    position.x = 430
    position.y = 320
    act(() => {
      raf.flush()
    })

    expect(useWindowStore.getState().windows[win.id]).toMatchObject({
      x: 430,
      y: 320,
    })
    expect(useWindowStore.getState().snapPreview).toEqual({
      id: win.id,
      zone: "left",
    })

    act(() => {
      result.current.handleDragEnd({ x: 1279, y: 360 })
    })
    expect(useWindowStore.getState().windows[win.id]).toMatchObject({
      snapped: "right",
      x: 644,
      width: 632,
    })
    expect(useWindowStore.getState().snapPreview).toBeNull()
    expect(useWindowStore.getState().interaction).toBeNull()
  })

  it("maximizes when released on the top edge and moves freely elsewhere", () => {
    const raf = stubAnimationFrames()
    const win = openWindow()
    const { motion } = createMotion({ x: 460, y: 330 })
    const { result } = renderHook(() => useWindowDrag(win, motion))

    act(() => {
      result.current.handleDragEnd({ x: 640, y: 2 })
    })
    expect(useWindowStore.getState().windows[win.id].maximized).toBe(true)

    const second = openWindow("browser")
    const secondHook = renderHook(() =>
      useWindowDrag(second, createMotion({ x: 470, y: 340 }).motion)
    )
    act(() => {
      secondHook.result.current.handleDragEnd({ x: 600, y: 360 })
    })
    expect(useWindowStore.getState().windows[second.id]).toMatchObject({
      x: 470,
      y: 340,
      snapped: null,
      maximized: false,
    })
    expect(useWindowStore.getState().interaction).toBeNull()
    expect(raf.requestAnimationFrame).not.toHaveBeenCalled()
  })

  it("cancels pending drag frames on release and unmount", () => {
    const raf = stubAnimationFrames()
    const win = openWindow()
    const { motion } = createMotion({ x: 450, y: 320 })
    const { result, unmount } = renderHook(() => useWindowDrag(win, motion))

    act(() => {
      result.current.handleDragStart()
      result.current.handleDrag({ x: 600, y: 400 })
    })
    act(() => {
      result.current.handleDragEnd({ x: 600, y: 400 })
    })
    expect(raf.cancelAnimationFrame).toHaveBeenCalledTimes(1)
    expect(useWindowStore.getState().windows[win.id]).toMatchObject({
      x: 450,
      y: 320,
    })

    act(() => {
      useWindowStore.getState().beginInteraction(win.id, "grabbing")
      result.current.handleDrag({ x: 700, y: 500 })
    })
    act(() => {
      unmount()
    })
    expect(raf.cancelAnimationFrame).toHaveBeenCalledTimes(2)
    expect(useWindowStore.getState().interaction).toBeNull()
  })
})
