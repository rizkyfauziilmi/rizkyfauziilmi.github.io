import * as React from "react"

import { rectsOverlap, type Bounds } from "@/lib/window/window-geometry"
import type { AppWindow } from "@/store/windows"

// Matches `bottom-3` on the dock wrapper.
const DOCK_BOTTOM_OFFSET = 12
// Pointer must reach the bottom window edge before the hidden dock peeks.
const BOTTOM_EDGE_TRIGGER = 8
const INITIAL_CARD_SIZE = { width: 0, height: 0 }

/**
 * Measures the content-sized dock card against the viewport and hides it when
 * a visible window overlaps it. The dock peeks back only when the pointer
 * reaches the bottom window edge, then stays open while hovering the dock.
 * Passing `locked` keeps the dock visible during an active drag. When
 * `autoHide` is false the dock reserves layout space and never hides. Returns
 * a ref for the dock card and the current hidden state.
 */
export function useDockVisibility(
  windows: Record<string, AppWindow>,
  bounds: Bounds,
  locked = false,
  autoHide = true
) {
  const cardRef = React.useRef<HTMLDivElement>(null)
  const [cardSize, setCardSize] = React.useState(INITIAL_CARD_SIZE)
  const [viewport, setViewport] = React.useState(() => ({
    width: typeof window === "undefined" ? 1280 : window.innerWidth,
    height: typeof window === "undefined" ? 720 : window.innerHeight,
  }))

  React.useEffect(() => {
    const card = cardRef.current
    if (!card) return
    const update = () =>
      setCardSize((current) => {
        const width = card.offsetWidth
        const height = card.offsetHeight
        return current.width === width && current.height === height
          ? current
          : { width, height }
      })
    update()
    const observer = new ResizeObserver(update)
    observer.observe(card)
    return () => observer.disconnect()
  }, [])

  React.useEffect(() => {
    const update = () =>
      setViewport((current) =>
        current.width === window.innerWidth &&
        current.height === window.innerHeight
          ? current
          : { width: window.innerWidth, height: window.innerHeight }
      )
    update()
    window.addEventListener("resize", update)
    return () => window.removeEventListener("resize", update)
  }, [])

  // Window rects are relative to the desktop bounds; the dock is measured in
  // viewport pixels, so add bounds.left/top before testing overlap.
  const dockRect = {
    x: (viewport.width - cardSize.width) / 2,
    y: viewport.height - DOCK_BOTTOM_OFFSET - cardSize.height,
    width: cardSize.width,
    height: cardSize.height,
  }
  const overlaps =
    cardSize.height > 0 &&
    Object.values(windows).some(
      (win) =>
        !win.minimized &&
        rectsOverlap(
          {
            x: bounds.left + win.x,
            y: bounds.top + win.y,
            width: win.width,
            height: win.height,
          },
          dockRect
        )
    )
  const [peek, setPeek] = React.useState(false)
  const hidden = autoHide && overlaps && !peek && !locked

  React.useEffect(() => {
    if (!autoHide) return
    const onPointerMove = (event: PointerEvent) => {
      const atBottomEdge =
        event.clientY >= viewport.height - BOTTOM_EDGE_TRIGGER
      setPeek((current) => {
        if (atBottomEdge) return true
        if (!current) return false
        const withinDock =
          event.clientX >= dockRect.x &&
          event.clientX <= dockRect.x + dockRect.width &&
          event.clientY >= dockRect.y
        return withinDock
      })
    }
    window.addEventListener("pointermove", onPointerMove, { passive: true })
    return () => window.removeEventListener("pointermove", onPointerMove)
  }, [autoHide, dockRect.x, dockRect.y, dockRect.width, viewport.height])

  return { cardRef, hidden }
}
