// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react"

import { useDockVisibility } from "@/features/dock/hooks/use-dock-visibility"
import type { Bounds } from "@/lib/window/window-geometry"
import type { AppWindow } from "@/store/windows"

const bounds: Bounds = { left: 0, top: 0, width: 1280, height: 720 }

function makeWindow(overrides: Partial<AppWindow> = {}): AppWindow {
  return {
    id: "window-1",
    appId: "library",
    title: "Library",
    x: 400,
    y: 690,
    width: 200,
    height: 60,
    restore: null,
    minimized: false,
    maximized: false,
    snapped: null,
    zIndex: 1,
    ...overrides,
  }
}

function Harness({
  windows,
  locked = false,
  autoHide = true,
}: {
  windows: Record<string, AppWindow>
  locked?: boolean
  autoHide?: boolean
}) {
  const { cardRef, hidden } = useDockVisibility(
    windows,
    bounds,
    locked,
    autoHide
  )
  return (
    <>
      <div ref={cardRef} data-testid="dock-card" />
      <output data-testid="hidden">{String(hidden)}</output>
    </>
  )
}

describe("useDockVisibility", () => {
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
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(360)
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(64)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it("measures the dock card and hides it when a window overlaps", () => {
    const { unmount } = render(<Harness windows={{ a: makeWindow() }} />)

    expect(observer.observe).toHaveBeenCalledWith(
      screen.getByTestId("dock-card")
    )
    expect(screen.getByTestId("hidden")).toHaveTextContent("true")

    unmount()
    expect(observer.disconnect).toHaveBeenCalledTimes(1)
  })

  it("ignores minimized or non-overlapping windows and reveals on peek", () => {
    const { rerender } = render(
      <Harness windows={{ a: makeWindow({ minimized: true }) }} />
    )
    expect(screen.getByTestId("hidden")).toHaveTextContent("false")

    rerender(<Harness windows={{ a: makeWindow({ y: 100 }) }} />)
    expect(screen.getByTestId("hidden")).toHaveTextContent("false")

    rerender(<Harness windows={{ a: makeWindow() }} />)
    expect(screen.getByTestId("hidden")).toHaveTextContent("true")

    // Hovering the hidden dock area away from the bottom edge does not reveal.
    act(() => {
      fireEvent.pointerMove(window, { clientX: 512, clientY: 700 })
    })
    expect(screen.getByTestId("hidden")).toHaveTextContent("true")

    act(() => {
      fireEvent.pointerMove(window, { clientX: 5, clientY: 760 })
    })
    expect(screen.getByTestId("hidden")).toHaveTextContent("false")

    // Once revealed, hovering the dock keeps it visible.
    act(() => {
      fireEvent.pointerMove(window, { clientX: 512, clientY: 700 })
    })
    expect(screen.getByTestId("hidden")).toHaveTextContent("false")

    act(() => {
      fireEvent.pointerMove(window, { clientX: 10, clientY: 10 })
    })
    expect(screen.getByTestId("hidden")).toHaveTextContent("true")

    // Hovering outside the dock after reveal does not keep it open.
    act(() => {
      fireEvent.pointerMove(window, { clientX: 512, clientY: 760 })
    })
    expect(screen.getByTestId("hidden")).toHaveTextContent("false")
    act(() => {
      fireEvent.pointerMove(window, { clientX: 900, clientY: 700 })
    })
    expect(screen.getByTestId("hidden")).toHaveTextContent("true")
  })

  it("stays visible while locked during a drag", () => {
    const { rerender } = render(
      <Harness windows={{ a: makeWindow() }} locked />
    )
    expect(screen.getByTestId("hidden")).toHaveTextContent("false")

    act(() => {
      fireEvent.pointerMove(window, { clientX: 10, clientY: 10 })
    })
    expect(screen.getByTestId("hidden")).toHaveTextContent("false")

    rerender(<Harness windows={{ a: makeWindow() }} />)
    expect(screen.getByTestId("hidden")).toHaveTextContent("true")
  })

  it("never hides while auto-hide is disabled and resumes overlap hiding", () => {
    const { rerender } = render(
      <Harness windows={{ a: makeWindow() }} autoHide={false} />
    )
    expect(screen.getByTestId("hidden")).toHaveTextContent("false")

    act(() => {
      fireEvent.pointerMove(window, { clientX: 512, clientY: 760 })
    })
    expect(screen.getByTestId("hidden")).toHaveTextContent("false")

    rerender(<Harness windows={{ a: makeWindow() }} autoHide />)
    expect(screen.getByTestId("hidden")).toHaveTextContent("true")

    act(() => {
      fireEvent.pointerMove(window, { clientX: 512, clientY: 760 })
    })
    expect(screen.getByTestId("hidden")).toHaveTextContent("false")
  })

  it("tracks the measured card width when the content-sized dock changes", () => {
    const width = vi
      .spyOn(HTMLElement.prototype, "offsetWidth", "get")
      .mockReturnValue(360)
    const { unmount } = render(
      <Harness
        windows={{ a: makeWindow({ x: 270, y: 690, width: 50, height: 60 }) }}
      />
    )
    // At the 1024px jsdom viewport a 360px dock spans x=332–692, so the window
    // ending at x=320 misses it.
    expect(screen.getByTestId("hidden")).toHaveTextContent("false")

    width.mockReturnValue(500)
    act(() => {
      observer.callback([], {} as ResizeObserver)
    })
    // Growing to 500px moves the centered dock to x=262–762 and overlaps.
    expect(screen.getByTestId("hidden")).toHaveTextContent("true")

    unmount()
  })

  it("ignores a missing card ref without measuring or observing", () => {
    function NoRefHarness() {
      const { hidden } = useDockVisibility({ a: makeWindow() }, bounds)
      return <output data-testid="hidden">{String(hidden)}</output>
    }

    render(<NoRefHarness />)
    expect(screen.getByTestId("hidden")).toHaveTextContent("false")
  })

  it("updates viewport bounds on resize and ignores unchanged sizes", () => {
    const originalWidth = Object.getOwnPropertyDescriptor(window, "innerWidth")
    const originalHeight = Object.getOwnPropertyDescriptor(
      window,
      "innerHeight"
    )
    try {
      render(<Harness windows={{ a: makeWindow({ y: 100 }) }} />)
      expect(screen.getByTestId("hidden")).toHaveTextContent("false")

      act(() => {
        Object.defineProperty(window, "innerWidth", {
          configurable: true,
          value: 800,
        })
        Object.defineProperty(window, "innerHeight", {
          configurable: true,
          value: 600,
        })
        fireEvent(window, new Event("resize"))
      })
      expect(screen.getByTestId("hidden")).toHaveTextContent("false")

      act(() => {
        fireEvent(window, new Event("resize"))
      })
      expect(screen.getByTestId("hidden")).toHaveTextContent("false")
    } finally {
      if (originalWidth && originalHeight) {
        Object.defineProperty(window, "innerWidth", originalWidth)
        Object.defineProperty(window, "innerHeight", originalHeight)
      }
    }
  })
})
