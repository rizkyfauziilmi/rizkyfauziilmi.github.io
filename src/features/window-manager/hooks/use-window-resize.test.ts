// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react"
import type { PointerEvent as ReactPointerEvent } from "react"

import type { WindowMotion } from "@/features/window-manager/hooks/use-window-motion"
import { useWindowResize } from "@/features/window-manager/hooks/use-window-resize"
import type { AppId } from "@/lib/window/apps"
import { useWindowStore } from "@/store/windows"

function openWindow(appId: AppId = "library") {
  useWindowStore.getState().openWindow(appId)
  return Object.values(useWindowStore.getState().windows).at(-1)!
}

function createMotion() {
  const set = () => vi.fn()
  return {
    x: { set: set() },
    y: { set: set() },
    width: { set: set() },
    height: { set: set() },
  } as unknown as WindowMotion & {
    x: { set: ReturnType<typeof vi.fn> }
    y: { set: ReturnType<typeof vi.fn> }
    width: { set: ReturnType<typeof vi.fn> }
    height: { set: ReturnType<typeof vi.fn> }
  }
}

function createHandle() {
  const listeners = new Map<string, Set<EventListener>>()
  const captured = new Set<number>()
  const handle = {
    addEventListener: vi.fn((type: string, listener: EventListener) => {
      const set = listeners.get(type) ?? new Set<EventListener>()
      set.add(listener)
      listeners.set(type, set)
    }),
    removeEventListener: vi.fn((type: string, listener: EventListener) => {
      listeners.get(type)?.delete(listener)
    }),
    setPointerCapture: vi.fn((pointerId: number) => {
      captured.add(pointerId)
    }),
    hasPointerCapture: vi.fn((pointerId: number) => captured.has(pointerId)),
    releasePointerCapture: vi.fn((pointerId: number) => {
      captured.delete(pointerId)
    }),
    dispatch(type: string, event: Event) {
      for (const listener of [...(listeners.get(type) ?? [])]) listener(event)
    },
  }
  return handle as typeof handle & { currentTarget: HTMLDivElement }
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

function startEvent(
  handle: ReturnType<typeof createHandle>,
  overrides: {
    button?: number
    pointerId?: number
    clientX?: number
    clientY?: number
  } = {}
) {
  return {
    button: 0,
    pointerId: 1,
    clientX: 300,
    clientY: 200,
    preventDefault: vi.fn(),
    stopPropagation: vi.fn(),
    currentTarget: handle,
    ...overrides,
  } as unknown as ReactPointerEvent<HTMLDivElement>
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe("useWindowResize", () => {
  it("coalesces pointer moves into frames and applies the final move on release", () => {
    const raf = stubAnimationFrames()
    const win = openWindow()
    const motion = createMotion()
    const handle = createHandle()
    const { result } = renderHook(() => useWindowResize(win, motion))

    const down = startEvent(handle)
    act(() => {
      result.current.startResize("se")(down)
    })

    expect(down.preventDefault).toHaveBeenCalledTimes(1)
    expect(down.stopPropagation).toHaveBeenCalledTimes(1)
    expect(handle.setPointerCapture).toHaveBeenCalledWith(1)
    expect(useWindowStore.getState().interaction).toEqual({
      id: win.id,
      cursor: "nwse-resize",
    })

    act(() => {
      handle.dispatch(
        "pointermove",
        new PointerEvent("pointermove", { pointerId: 2, clientX: 900 })
      )
      handle.dispatch(
        "pointermove",
        new PointerEvent("pointermove", {
          pointerId: 1,
          clientX: 350,
          clientY: 230,
        })
      )
      handle.dispatch(
        "pointermove",
        new PointerEvent("pointermove", {
          pointerId: 1,
          clientX: 370,
          clientY: 260,
        })
      )
    })
    expect(raf.requestAnimationFrame).toHaveBeenCalledTimes(1)
    expect(useWindowStore.getState().windows[win.id]).toMatchObject({
      width: 720,
      height: 480,
    })

    act(() => {
      raf.flush()
    })
    expect(useWindowStore.getState().windows[win.id]).toMatchObject({
      x: 280,
      y: 120,
      width: 790,
      height: 540,
    })
    expect(motion.x.set).toHaveBeenCalledWith(280)
    expect(motion.width.set).toHaveBeenLastCalledWith(790)

    act(() => {
      handle.dispatch(
        "pointermove",
        new PointerEvent("pointermove", {
          pointerId: 1,
          clientX: 380,
          clientY: 270,
        })
      )
    })
    expect(raf.frameCount()).toBe(1)

    act(() => {
      handle.dispatch(
        "pointerup",
        new PointerEvent("pointerup", { pointerId: 1 })
      )
    })

    expect(raf.cancelAnimationFrame).toHaveBeenCalledTimes(1)
    expect(useWindowStore.getState().windows[win.id]).toMatchObject({
      x: 280,
      y: 120,
      width: 800,
      height: 550,
    })
    expect(motion.height.set).toHaveBeenLastCalledWith(550)
    expect(useWindowStore.getState().interaction).toBeNull()
    expect(handle.releasePointerCapture).toHaveBeenCalledWith(1)

    act(() => {
      handle.dispatch(
        "pointermove",
        new PointerEvent("pointermove", { pointerId: 1, clientX: 400 })
      )
    })
    expect(raf.requestAnimationFrame).toHaveBeenCalledTimes(2)
  })

  it("mirrors clamped snapped-neighbor sizes back into motion values", () => {
    const raf = stubAnimationFrames()
    const left = openWindow("library")
    const right = openWindow("browser")
    useWindowStore.getState().snapWindow(left.id, "left")
    useWindowStore.getState().snapWindow(right.id, "right")
    const snappedLeft = useWindowStore.getState().windows[left.id]
    const motion = createMotion()
    const handle = createHandle()
    const { result } = renderHook(() => useWindowResize(snappedLeft, motion))

    act(() => {
      result.current.startResize("e")(startEvent(handle))
      handle.dispatch(
        "pointermove",
        new PointerEvent("pointermove", { pointerId: 1, clientX: 1300 })
      )
      raf.flush()
    })

    expect(useWindowStore.getState().windows[left.id]).toMatchObject({
      x: 4,
      width: 944,
    })
    expect(useWindowStore.getState().windows[right.id]).toMatchObject({
      x: 956,
      width: 320,
    })
    expect(motion.x.set).toHaveBeenLastCalledWith(4)
    expect(motion.y.set).toHaveBeenLastCalledWith(4)
    expect(motion.width.set).toHaveBeenLastCalledWith(944)
    expect(motion.height.set).toHaveBeenLastCalledWith(712)
  })

  it("ignores non-primary buttons and maximized windows", () => {
    const win = openWindow()
    const motion = createMotion()
    const handle = createHandle()
    const { result } = renderHook(() => useWindowResize(win, motion))

    act(() => {
      result.current.startResize("e")(startEvent(handle, { button: 2 }))
    })
    expect(handle.setPointerCapture).not.toHaveBeenCalled()

    act(() => {
      useWindowStore.getState().toggleMaximize(win.id)
    })
    const maximized = useWindowStore.getState().windows[win.id]
    const maximizedHook = renderHook(() => useWindowResize(maximized, motion))
    act(() => {
      maximizedHook.result.current.startResize("e")(
        startEvent(handle, { button: 0 })
      )
    })
    expect(handle.setPointerCapture).not.toHaveBeenCalled()
    expect(useWindowStore.getState().interaction).toBeNull()
  })

  it("cancels pending frames on unmount and skips released pointer capture", () => {
    const raf = stubAnimationFrames()
    const win = openWindow()
    const motion = createMotion()
    const handle = createHandle()
    const { result, unmount } = renderHook(() => useWindowResize(win, motion))

    act(() => {
      result.current.startResize("se")(startEvent(handle))
      handle.dispatch(
        "pointermove",
        new PointerEvent("pointermove", { pointerId: 1, clientX: 350 })
      )
    })
    expect(raf.frameCount()).toBe(1)

    act(() => {
      handle.releasePointerCapture(1)
      handle.releasePointerCapture.mockClear()
      unmount()
    })

    expect(raf.cancelAnimationFrame).toHaveBeenCalledTimes(1)
    expect(handle.releasePointerCapture).not.toHaveBeenCalled()
    expect(useWindowStore.getState().interaction).toBeNull()
  })

  it("mirrors the requested rect when the window closes mid-resize", () => {
    const raf = stubAnimationFrames()
    const win = openWindow()
    const motion = createMotion()
    const handle = createHandle()
    const { result } = renderHook(() => useWindowResize(win, motion))

    act(() => {
      result.current.startResize("se")(startEvent(handle))
      useWindowStore.getState().closeWindow(win.id)
      handle.dispatch(
        "pointermove",
        new PointerEvent("pointermove", {
          pointerId: 1,
          clientX: 350,
          clientY: 240,
        })
      )
      raf.flush()
    })

    expect(motion.x.set).toHaveBeenLastCalledWith(280)
    expect(motion.y.set).toHaveBeenLastCalledWith(120)
    expect(motion.width.set).toHaveBeenLastCalledWith(770)
    expect(motion.height.set).toHaveBeenLastCalledWith(520)
  })

  it("leaves another window's interaction alone when unmounting", () => {
    const win = openWindow()
    const motion = createMotion()
    const handle = createHandle()
    const { unmount } = renderHook(() => useWindowResize(win, motion))

    act(() => {
      useWindowStore.getState().beginInteraction("other", "grabbing")
    })
    unmount()

    expect(useWindowStore.getState().interaction).toEqual({
      id: "other",
      cursor: "grabbing",
    })
    expect(handle.releasePointerCapture).not.toHaveBeenCalled()
  })

  it("finishes pending moves on blur and cleans up an active resize on unmount", () => {
    const raf = stubAnimationFrames()
    const win = openWindow()
    const motion = createMotion()
    const handle = createHandle()
    const { result, unmount } = renderHook(() => useWindowResize(win, motion))

    act(() => {
      result.current.startResize("se")(startEvent(handle))
      handle.dispatch(
        "pointermove",
        new PointerEvent("pointermove", {
          pointerId: 1,
          clientX: 360,
          clientY: 240,
        })
      )
    })
    act(() => {
      window.dispatchEvent(new Event("blur"))
    })

    expect(useWindowStore.getState().interaction).toBeNull()
    expect(useWindowStore.getState().windows[win.id]).toMatchObject({
      width: 780,
      height: 520,
    })
    expect(raf.frameCount()).toBe(0)

    act(() => {
      result.current.startResize("se")(startEvent(handle, { pointerId: 3 }))
    })
    expect(useWindowStore.getState().interaction?.id).toBe(win.id)
    unmount()

    expect(useWindowStore.getState().interaction).toBeNull()
    expect(handle.releasePointerCapture).toHaveBeenCalledWith(3)
    expect(raf.frameCount()).toBe(0)
  })
})
