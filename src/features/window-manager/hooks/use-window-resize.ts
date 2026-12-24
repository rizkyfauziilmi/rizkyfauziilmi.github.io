import * as React from "react"

import type { WindowMotion } from "@/features/window-manager/hooks/use-window-motion"
import { RESIZE_CURSORS } from "@/features/window-manager/lib/resize-config"
import { resizeRect, type ResizeDirection } from "@/lib/window/window-geometry"
import { useWindowStore, type AppWindow } from "@/store/windows"

/**
 * Returns a resize-start handler for each edge/corner handle.
 * Pointer capture keeps the gesture alive outside the handle, and snapped
 * neighbors are resized through the window store.
 */
export function useWindowResize(win: AppWindow, motion: WindowMotion) {
  const cleanupPointer = React.useRef<(() => void) | null>(null)

  React.useEffect(() => {
    return () => {
      cleanupPointer.current?.()
      const state = useWindowStore.getState()
      if (state.interaction?.id === win.id) state.endInteraction(win.id)
    }
  }, [win.id])

  const startResize =
    (direction: ResizeDirection) =>
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (event.button !== 0 || win.maximized) return
      event.preventDefault()
      event.stopPropagation()
      const handle = event.currentTarget
      const pointerId = event.pointerId
      handle.setPointerCapture(pointerId)
      const startRect = {
        x: win.x,
        y: win.y,
        width: win.width,
        height: win.height,
      }
      const startClientX = event.clientX
      const startClientY = event.clientY
      const cursor = RESIZE_CURSORS[direction]
      useWindowStore.getState().beginInteraction(win.id, cursor)

      let raf = 0
      let pendingPoint: { x: number; y: number } | null = null

      function applyMove() {
        if (!pendingPoint) return
        const { x, y } = pendingPoint
        pendingPoint = null
        const state = useWindowStore.getState()
        const rect = resizeRect(
          startRect,
          direction,
          x - startClientX,
          y - startClientY,
          state.bounds
        )
        state.resizeWindow(win.id, rect, direction)
        // Snapped neighbours can clamp the requested box; mirror the state
        // result back into motion values so visual bounds stay in sync.
        const applied = useWindowStore.getState().windows[win.id] ?? rect
        motion.x.set(applied.x)
        motion.y.set(applied.y)
        motion.width.set(applied.width)
        motion.height.set(applied.height)
      }

      function cleanup() {
        if (raf) {
          cancelAnimationFrame(raf)
          raf = 0
        }
        pendingPoint = null
        handle.removeEventListener("pointermove", onMove)
        handle.removeEventListener("pointerup", finish)
        handle.removeEventListener("pointercancel", finish)
        window.removeEventListener("blur", finish)
        if (handle.hasPointerCapture(pointerId)) {
          handle.releasePointerCapture(pointerId)
        }
        cleanupPointer.current = null
      }

      function finish() {
        if (raf) {
          cancelAnimationFrame(raf)
          raf = 0
        }
        applyMove()
        cleanup()
        useWindowStore.getState().endInteraction(win.id)
      }

      // rAF coalesces high-frequency pointer moves into one store update per
      // frame; the latest point is applied so release never drops the gesture.
      function onMove(moveEvent: PointerEvent) {
        if (moveEvent.pointerId !== pointerId) return
        pendingPoint = { x: moveEvent.clientX, y: moveEvent.clientY }
        if (raf) return
        raf = requestAnimationFrame(() => {
          raf = 0
          applyMove()
        })
      }

      cleanupPointer.current = finish
      handle.addEventListener("pointermove", onMove, { passive: true })
      handle.addEventListener("pointerup", finish)
      handle.addEventListener("pointercancel", finish)
      window.addEventListener("blur", finish)
    }

  return { startResize }
}
