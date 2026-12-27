import * as React from "react"
import { useDragControls } from "motion/react"

import type { WindowMotion } from "@/features/window-manager/hooks/use-window-motion"
import { useWindowRestore } from "@/features/window-manager/hooks/use-window-restore"
import { detectSnapZone } from "@/lib/window/window-geometry"
import { useWindowStore, type AppWindow } from "@/store/windows"

/**
 * Handles title-bar dragging, double-click maximize, and restoring a
 * maximized/snapped window into a drag gesture. Pointer moves are coalesced
 * with requestAnimationFrame and snap zones are detected at the pointer.
 */
const DOUBLE_PRESS_MS = 400
const DOUBLE_PRESS_DISTANCE = 6
const DOUBLE_CLICK_SUPPRESS_MS = 500

type TitlePress = { time: number; x: number; y: number }

function isDoublePress(
  last: TitlePress | null,
  now: number,
  x: number,
  y: number
) {
  return (
    last !== null &&
    now - last.time < DOUBLE_PRESS_MS &&
    Math.abs(x - last.x) < DOUBLE_PRESS_DISTANCE &&
    Math.abs(y - last.y) < DOUBLE_PRESS_DISTANCE
  )
}

export function useWindowDrag(win: AppWindow, motion: WindowMotion) {
  const dragControls = useDragControls()
  const { beginRestoreGesture } = useWindowRestore(win.id, motion, (event) =>
    dragControls.start(event)
  )
  const dragRaf = React.useRef(0)
  const dragPoint = React.useRef<{ x: number; y: number } | null>(null)
  const lastTitlePress = React.useRef<TitlePress | null>(null)
  const suppressTitleDoubleClick = React.useRef(false)
  const suppressTimer = React.useRef(0)
  const titleDragMoved = React.useRef(false)

  const focusWindow = useWindowStore((state) => state.focusWindow)
  const toggleMaximize = useWindowStore((state) => state.toggleMaximize)

  React.useEffect(() => {
    return () => {
      if (dragRaf.current) cancelAnimationFrame(dragRaf.current)
      window.clearTimeout(suppressTimer.current)
      const state = useWindowStore.getState()
      if (state.interaction?.id === win.id) state.endInteraction(win.id)
    }
  }, [win.id])

  const handleTitlePointerDown = (
    event: React.PointerEvent<HTMLDivElement>
  ) => {
    if (event.button !== 0) return
    if ((event.target as HTMLElement).closest("[data-window-control]")) return
    const now = Date.now()
    const doublePress = isDoublePress(
      lastTitlePress.current,
      now,
      event.clientX,
      event.clientY
    )
    // Manual double-press detection lets maximized windows toggle on title
    // double-click; suppress the synthetic dblclick emitted right after it.
    lastTitlePress.current = { time: now, x: event.clientX, y: event.clientY }
    if (!doublePress) titleDragMoved.current = false
    if (win.maximized) {
      if (doublePress) {
        suppressTitleDoubleClick.current = true
        window.clearTimeout(suppressTimer.current)
        suppressTimer.current = window.setTimeout(() => {
          suppressTitleDoubleClick.current = false
        }, DOUBLE_CLICK_SUPPRESS_MS)
      }
      focusWindow(win.id)
      beginRestoreGesture(event, "maximize", doublePress)
      return
    }
    focusWindow(win.id)
    if (win.snapped) {
      beginRestoreGesture(event, "snap")
      return
    }
    dragControls.start(event)
  }

  const handleTitleDoubleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("[data-window-control]")) return
    const suppress = suppressTitleDoubleClick.current
    const dragged = titleDragMoved.current
    suppressTitleDoubleClick.current = false
    titleDragMoved.current = false
    if (suppress || dragged) return
    toggleMaximize(win.id)
  }

  const handleDragStart = () => {
    titleDragMoved.current = true
    useWindowStore.getState().beginInteraction(win.id, "grabbing")
  }

  // rAF collapses high-frequency pointer moves into one store update per frame;
  // the latest point is reused for snap-zone detection.
  const handleDrag = (point: { x: number; y: number }) => {
    dragPoint.current = point
    if (dragRaf.current) return
    dragRaf.current = requestAnimationFrame(() => {
      dragRaf.current = 0
      const state = useWindowStore.getState()
      state.moveWindow(win.id, motion.x.get(), motion.y.get())
      const current = dragPoint.current
      if (!current) return
      const zone = detectSnapZone(current.x, current.y, state.bounds)
      state.setSnapPreview(zone ? { id: win.id, zone } : null)
    })
  }

  const handleDragEnd = (point: { x: number; y: number }) => {
    if (dragRaf.current) {
      cancelAnimationFrame(dragRaf.current)
      dragRaf.current = 0
    }
    dragPoint.current = null
    const state = useWindowStore.getState()
    const target = detectSnapZone(point.x, point.y, state.bounds)
    state.setSnapPreview(null)
    if (target === "maximize") {
      state.toggleMaximize(win.id)
    } else if (target) {
      state.snapWindow(win.id, target)
    } else {
      state.moveWindow(win.id, motion.x.get(), motion.y.get())
    }
    state.endInteraction(win.id)
  }

  return {
    dragControls,
    handleTitlePointerDown,
    handleTitleDoubleClick,
    handleDragStart,
    handleDrag,
    handleDragEnd,
  }
}
