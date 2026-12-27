// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react"

import { WindowLayer } from "@/features/window-manager/components/window-layer"
import type { Bounds } from "@/lib/window/window-geometry"
import { useDockStore } from "@/store/dock"
import { useWindowStore, type AppWindow } from "@/store/windows"

function rect(bounds: Bounds): DOMRect {
  return {
    ...bounds,
    x: bounds.left,
    y: bounds.top,
    right: bounds.left + bounds.width,
    bottom: bounds.top + bounds.height,
    toJSON: () => bounds,
  }
}

describe("WindowLayer", () => {
  let observer: {
    callback: ResizeObserverCallback
    observe: ReturnType<typeof vi.fn>
    disconnect: ReturnType<typeof vi.fn>
  }

  beforeEach(() => {
    class ResizeObserverStub implements ResizeObserver {
      callback: ResizeObserverCallback
      observe = vi.fn()
      unobserve = vi.fn()
      disconnect = vi.fn()

      constructor(callback: ResizeObserverCallback) {
        this.callback = callback
        observer = {
          callback,
          observe: this.observe,
          disconnect: this.disconnect,
        }
      }
    }
    vi.stubGlobal("ResizeObserver", ResizeObserverStub)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    document.body.style.userSelect = ""
    document.body.style.cursor = ""
  })

  it("syncs bounds from the layer rect and cleans up observers and listeners", () => {
    const getBoundingClientRect = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockReturnValue(rect({ left: 10, top: 20, width: 600, height: 400 }))
    const { container, unmount } = render(<WindowLayer />)
    const layer = container.querySelector("[data-window-layer]")

    expect(observer.observe).toHaveBeenCalledWith(layer)
    expect(useWindowStore.getState().bounds).toEqual({
      left: 10,
      top: 20,
      width: 600,
      height: 400,
    })

    getBoundingClientRect.mockReturnValue(
      rect({ left: 12, top: 24, width: 500, height: 300 })
    )
    fireEvent(window, new Event("resize"))
    expect(useWindowStore.getState().bounds).toEqual({
      left: 12,
      top: 24,
      width: 500,
      height: 300,
    })

    getBoundingClientRect.mockReturnValue(
      rect({ left: 14, top: 28, width: 700, height: 500 })
    )
    act(() => {
      observer.callback([], {} as ResizeObserver)
    })
    expect(useWindowStore.getState().bounds).toEqual({
      left: 14,
      top: 28,
      width: 700,
      height: 500,
    })

    unmount()
    expect(observer.disconnect).toHaveBeenCalledTimes(1)
    fireEvent(window, new Event("resize"))
    expect(useWindowStore.getState().bounds).toEqual({
      left: 14,
      top: 28,
      width: 700,
      height: 500,
    })
  })

  it("re-measures bounds when dock auto-hide toggles", () => {
    const getBoundingClientRect = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockReturnValue(rect({ left: 0, top: 0, width: 800, height: 600 }))
    render(<WindowLayer />)
    expect(useWindowStore.getState().bounds).toEqual({
      left: 0,
      top: 0,
      width: 800,
      height: 600,
    })

    getBoundingClientRect.mockReturnValue(
      rect({ left: 0, top: 0, width: 800, height: 520 })
    )
    act(() => {
      useDockStore.getState().setAutoHide(false)
    })
    expect(useWindowStore.getState().bounds).toEqual({
      left: 0,
      top: 0,
      width: 800,
      height: 520,
    })
  })

  it("renders visible windows, focus state, snap previews, and locked body styles", () => {
    useWindowStore.getState().openWindow("library")
    useWindowStore.getState().openWindow("browser")
    const [first, second] = Object.values(useWindowStore.getState().windows)
    useWindowStore.getState().minimizeWindow(second.id)
    useWindowStore.getState().beginInteraction(first.id, "ew-resize")
    useWindowStore.getState().setSnapPreview({ id: first.id, zone: "left" })
    document.body.style.userSelect = "text"
    document.body.style.cursor = "pointer"

    const renderApp = vi.fn((win: AppWindow, focused: boolean) => (
      <p data-testid={`app-${win.id}`}>{`${win.title}:${focused}`}</p>
    ))
    const { container } = render(<WindowLayer renderApp={renderApp} />)
    const layer = container.querySelector<HTMLElement>("[data-window-layer]")
    const windows = Object.values(useWindowStore.getState().windows)

    expect(screen.getAllByRole("dialog")).toHaveLength(1)
    expect(screen.getByText(`${first.title}:true`)).toBeInTheDocument()
    expect(screen.queryByText(second.title)).not.toBeInTheDocument()
    expect(renderApp).toHaveBeenCalledTimes(1)
    expect(renderApp).toHaveBeenCalledWith(
      expect.objectContaining({ id: first.id }),
      true
    )
    expect(layer).toHaveClass("select-none")
    expect(layer).toHaveStyle({ cursor: "ew-resize" })
    expect(container.querySelector("[data-snap-preview]")).toBeInTheDocument()
    expect(document.body.style.userSelect).toBe("none")
    expect(document.body.style.cursor).toBe("ew-resize")
    expect(windows).toHaveLength(2)

    act(() => {
      useWindowStore.getState().endInteraction(first.id)
    })
    expect(layer).not.toHaveClass("select-none")
    expect(document.body.style.userSelect).toBe("text")
    expect(document.body.style.cursor).toBe("pointer")
  })

  it("renders the default content without a renderApp callback", () => {
    useWindowStore.getState().openWindow("library")
    render(<WindowLayer />)

    expect(screen.getByRole("dialog", { name: "Library" })).toBeInTheDocument()
  })
})
