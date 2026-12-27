// @vitest-environment jsdom
import { act, render } from "@testing-library/react"
import type * as React from "react"

const captured = vi.hoisted(() => ({
  props: null as Record<string, unknown> | null,
}))

vi.mock("motion/react", () => ({
  motion: {
    div: (props: Record<string, unknown>) => {
      captured.props = props
      const rest = { ...props }
      for (const key of [
        "children",
        "initial",
        "animate",
        "exit",
        "transition",
        "drag",
        "dragListener",
        "dragControls",
        "dragMomentum",
        "dragElastic",
        "dragConstraints",
        "onDrag",
        "onDragEnd",
        "onDragStart",
        "style",
      ]) {
        delete rest[key]
      }
      return <div {...rest}>{props.children as React.ReactNode}</div>
    },
  },
  useDragControls: () => ({ start: vi.fn() }),
  useMotionValue: (initial: number) => {
    let value = initial
    return {
      get: () => value,
      set: (next: number) => {
        value = next
      },
      stop: vi.fn(),
    }
  },
}))

import { AppWindow } from "@/features/window-manager/components/app-window"
import type { Bounds } from "@/lib/window/window-geometry"
import { useDockStore } from "@/store/dock"
import { useWindowStore } from "@/store/windows"

const bounds: Bounds = { left: 0, top: 0, width: 1280, height: 720 }

describe("AppWindow motion drag handlers", () => {
  it("updates snap previews while dragging and snaps on release", () => {
    let nextFrame = 0
    const frames = new Map<number, FrameRequestCallback>()
    vi.stubGlobal(
      "requestAnimationFrame",
      vi.fn((callback: FrameRequestCallback) => {
        frames.set(++nextFrame, callback)
        return nextFrame
      })
    )
    vi.stubGlobal(
      "cancelAnimationFrame",
      vi.fn((id: number) => {
        frames.delete(id)
      })
    )

    useWindowStore.getState().openWindow("library")
    const win = Object.values(useWindowStore.getState().windows)[0]

    render(<AppWindow win={win} bounds={bounds} focused interacting={false} />)

    act(() => {
      const onDragStart = captured.props?.onDragStart as () => void
      const onDrag = captured.props?.onDrag as (
        event: unknown,
        info: { point: { x: number; y: number } }
      ) => void
      onDragStart()
      onDrag({}, { point: { x: 640, y: 2 } })
      for (const callback of [...frames.values()]) callback(16)
    })

    expect(useWindowStore.getState().interaction).toEqual({
      id: win.id,
      cursor: "grabbing",
    })
    expect(useWindowStore.getState().snapPreview).toEqual({
      id: win.id,
      zone: "maximize",
    })

    act(() => {
      const onDragEnd = captured.props?.onDragEnd as (
        event: unknown,
        info: { point: { x: number; y: number } }
      ) => void
      onDragEnd({}, { point: { x: 2, y: 360 } })
    })

    expect(useWindowStore.getState().windows[win.id]).toMatchObject({
      snapped: "left",
      x: 4,
      width: 632,
    })
    expect(useWindowStore.getState().snapPreview).toBeNull()
    expect(useWindowStore.getState().interaction).toBeNull()
    vi.unstubAllGlobals()
  })

  it("constrains the window above the dock when auto-hide is disabled", () => {
    useWindowStore.getState().openWindow("library")
    const win = Object.values(useWindowStore.getState().windows)[0]
    const { rerender } = render(
      <AppWindow win={win} bounds={bounds} focused interacting={false} />
    )
    expect(captured.props?.dragConstraints).toEqual({
      left: -(win.width - 80),
      top: 0,
      right: bounds.width - 80,
      bottom: bounds.height - 40,
    })

    act(() => {
      useDockStore.getState().setAutoHide(false)
    })
    rerender(
      <AppWindow win={win} bounds={bounds} focused interacting={false} />
    )
    expect(captured.props?.dragConstraints).toEqual({
      left: -(win.width - 80),
      top: 0,
      right: bounds.width - 80,
      bottom: bounds.height - win.height,
    })
  })
})
