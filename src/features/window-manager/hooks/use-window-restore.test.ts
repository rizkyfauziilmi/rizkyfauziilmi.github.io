// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react"
import type { PointerEvent as ReactPointerEvent } from "react"

import type { WindowMotion } from "@/features/window-manager/hooks/use-window-motion"
import { useWindowRestore } from "@/features/window-manager/hooks/use-window-restore"
import type { AppId } from "@/lib/window/apps"
import { useDockStore } from "@/store/dock"
import { useWindowStore } from "@/store/windows"

function openWindow(appId: AppId = "library") {
  useWindowStore.getState().openWindow(appId)
  return Object.values(useWindowStore.getState().windows).at(-1)!
}

function createMotion() {
  const values = { x: 0, y: 0, width: 0, height: 0 }
  const makeValue = (key: keyof typeof values) => ({
    get: () => values[key],
    set: vi.fn((value: number) => {
      values[key] = value
    }),
    stop: vi.fn(),
  })
  return {
    motion: {
      x: makeValue("x"),
      y: makeValue("y"),
      width: makeValue("width"),
      height: makeValue("height"),
    } as unknown as WindowMotion,
    values,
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

function pointerDown(
  clientX: number,
  clientY: number,
  pointerId = 1,
  handle = createPointerHandle()
) {
  return {
    nativeEvent: new PointerEvent("pointerdown", {
      pointerId,
      clientX,
      clientY,
    }),
    currentTarget: handle,
  } as unknown as ReactPointerEvent<HTMLDivElement>
}

function dispatchPointer(
  type: string,
  { clientX = 0, clientY = 0, pointerId = 1 } = {}
) {
  act(() => {
    window.dispatchEvent(
      new PointerEvent(type, { pointerId, clientX, clientY })
    )
  })
}

describe("useWindowRestore", () => {
  it("restores a maximized window on click but ignores other pointers and tiny jitter", () => {
    const win = openWindow()
    useWindowStore.getState().toggleMaximize(win.id)
    const { motion } = createMotion()
    const startDrag = vi.fn()
    const handle = createPointerHandle()
    const { result } = renderHook(() =>
      useWindowRestore(win.id, motion, startDrag)
    )

    act(() => {
      result.current.beginRestoreGesture(
        pointerDown(100, 20, 1, handle),
        "maximize",
        true
      )
    })
    expect(handle.setPointerCapture).toHaveBeenCalledWith(1)
    dispatchPointer("pointermove", { clientX: 102, clientY: 22 })
    dispatchPointer("pointermove", { clientX: 400, clientY: 300, pointerId: 2 })
    dispatchPointer("pointerup", { pointerId: 2 })
    expect(useWindowStore.getState().windows[win.id].maximized).toBe(true)

    dispatchPointer("pointerup")
    expect(useWindowStore.getState().windows[win.id].maximized).toBe(false)
    expect(handle.releasePointerCapture).toHaveBeenCalledWith(1)
    expect(startDrag).not.toHaveBeenCalled()

    act(() => {
      useWindowStore.getState().toggleMaximize(win.id)
      result.current.beginRestoreGesture(pointerDown(100, 20), "maximize", true)
    })
    act(() => {
      window.dispatchEvent(new Event("blur"))
    })
    expect(useWindowStore.getState().windows[win.id].maximized).toBe(false)
  })

  it("leaves a snapped window in place when released without moving", () => {
    const win = openWindow()
    useWindowStore.getState().snapWindow(win.id, "left")
    const { motion } = createMotion()
    const startDrag = vi.fn()
    const { result } = renderHook(() =>
      useWindowRestore(win.id, motion, startDrag)
    )

    act(() => {
      result.current.beginRestoreGesture(pointerDown(100, 20), "snap")
    })
    dispatchPointer("pointerup")

    expect(useWindowStore.getState().windows[win.id].snapped).toBe("left")
    expect(startDrag).not.toHaveBeenCalled()
  })

  it("restores and drags a maximized window while preserving the grab ratio", () => {
    const win = openWindow()
    useWindowStore.getState().toggleMaximize(win.id)
    const { motion, values } = createMotion()
    const startDrag = vi.fn()
    const { result } = renderHook(() =>
      useWindowRestore(win.id, motion, startDrag)
    )

    act(() => {
      result.current.beginRestoreGesture(pointerDown(100, 20), "maximize")
    })
    dispatchPointer("pointermove", { clientX: 300, clientY: 100 })

    expect(startDrag).toHaveBeenCalledTimes(1)
    expect(motion.x.stop).toHaveBeenCalledTimes(1)
    expect(motion.y.stop).toHaveBeenCalledTimes(1)
    expect(motion.width.stop).toHaveBeenCalledTimes(1)
    expect(motion.height.stop).toHaveBeenCalledTimes(1)
    expect(values).toEqual({
      x: 243.75,
      y: 80,
      width: 720,
      height: 480,
    })
    expect(useWindowStore.getState().windows[win.id]).toMatchObject({
      x: 243.75,
      y: 80,
      width: 720,
      height: 480,
      maximized: false,
      snapped: null,
      restore: null,
    })
  })

  it("unsnaps and drags a snapped window from its pointer grab point", () => {
    const win = openWindow()
    useWindowStore.getState().snapWindow(win.id, "left")
    const { motion, values } = createMotion()
    const startDrag = vi.fn()
    const { result } = renderHook(() =>
      useWindowRestore(win.id, motion, startDrag)
    )

    act(() => {
      result.current.beginRestoreGesture(pointerDown(300, 100), "snap")
    })
    dispatchPointer("pointermove", { clientX: 340, clientY: 140 })

    const restored = useWindowStore.getState().windows[win.id]
    expect(startDrag).toHaveBeenCalledTimes(1)
    expect(restored.snapped).toBeNull()
    expect(restored.restore).toBeNull()
    expect(restored.x).toBeCloseTo(2.7848, 3)
    expect(restored.y).toBe(100)
    expect(values).toEqual({
      x: restored.x,
      y: restored.y,
      width: restored.width,
      height: restored.height,
    })
  })

  it("restores snapped windows above the dock when auto-hide is off", () => {
    const win = openWindow()
    useWindowStore.getState().snapWindow(win.id, "left")
    useDockStore.getState().setAutoHide(false)
    const { motion } = createMotion()
    const startDrag = vi.fn()
    const { result } = renderHook(() =>
      useWindowRestore(win.id, motion, startDrag)
    )

    act(() => {
      result.current.beginRestoreGesture(pointerDown(300, 100), "snap")
    })
    dispatchPointer("pointermove", { clientX: 340, clientY: 1000 })

    const restored = useWindowStore.getState().windows[win.id]
    expect(startDrag).toHaveBeenCalledTimes(1)
    expect(restored.y).toBe(720 - restored.height)
    expect(restored.y + restored.height).toBe(720)
  })

  it("uses the current rect when no restore rect exists and no width is known", () => {
    const win = openWindow()
    useWindowStore.setState((state) => ({
      windows: {
        ...state.windows,
        [win.id]: {
          ...state.windows[win.id],
          maximized: true,
          width: 0,
          restore: null,
        },
      },
    }))
    const { motion, values } = createMotion()
    const startDrag = vi.fn()
    const { result } = renderHook(() =>
      useWindowRestore(win.id, motion, startDrag)
    )

    act(() => {
      result.current.beginRestoreGesture(pointerDown(100, 20), "maximize")
    })
    dispatchPointer("pointermove", { clientX: 200, clientY: 80 })

    expect(startDrag).toHaveBeenCalledTimes(1)
    expect(values.x).toBe(200)
    expect(values.width).toBeGreaterThanOrEqual(320)
    expect(useWindowStore.getState().windows[win.id].maximized).toBe(false)
  })

  it("aborts the drag when the window disappears or changes state", () => {
    const first = openWindow("library")
    useWindowStore.getState().toggleMaximize(first.id)
    const { motion } = createMotion()
    const startDrag = vi.fn()
    const { result } = renderHook(() =>
      useWindowRestore(first.id, motion, startDrag)
    )

    act(() => {
      result.current.beginRestoreGesture(pointerDown(100, 20), "maximize")
      useWindowStore.getState().closeWindow(first.id)
    })
    dispatchPointer("pointermove", { clientX: 300, clientY: 100 })
    expect(startDrag).not.toHaveBeenCalled()

    const second = openWindow("browser")
    useWindowStore.getState().toggleMaximize(second.id)
    const secondHook = renderHook(() =>
      useWindowRestore(second.id, motion, startDrag)
    )
    act(() => {
      secondHook.result.current.beginRestoreGesture(
        pointerDown(100, 20),
        "maximize"
      )
      useWindowStore.getState().toggleMaximize(second.id)
    })
    dispatchPointer("pointermove", { clientX: 300, clientY: 100 })
    expect(startDrag).not.toHaveBeenCalled()
    expect(useWindowStore.getState().windows[second.id].maximized).toBe(false)
  })

  it("cleans up pending gestures when restarted or unmounted", () => {
    const win = openWindow()
    useWindowStore.getState().toggleMaximize(win.id)
    const { motion } = createMotion()
    const startDrag = vi.fn()
    const { result, unmount } = renderHook(() =>
      useWindowRestore(win.id, motion, startDrag)
    )

    act(() => {
      result.current.beginRestoreGesture(pointerDown(100, 20), "maximize")
      result.current.beginRestoreGesture(pointerDown(100, 20), "maximize")
    })
    unmount()
    dispatchPointer("pointermove", { clientX: 300, clientY: 100 })
    dispatchPointer("pointerup")

    expect(startDrag).not.toHaveBeenCalled()
    expect(useWindowStore.getState().windows[win.id].maximized).toBe(true)
  })
})
