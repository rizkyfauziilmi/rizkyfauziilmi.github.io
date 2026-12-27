import * as React from "react"
import { flushSync } from "react-dom"

import type { WindowMotion } from "@/features/window-manager/hooks/use-window-motion"
import {
  TITLE_BAR_HEIGHT,
  clampMoveRect,
  clampRect,
  type Rect,
} from "@/lib/window/window-geometry"
import { useDockStore } from "@/store/dock"
import { useWindowStore } from "@/store/windows"

/**
 * Turns pointer presses on a maximized/snapped title bar into either a
 * restore-on-click or a drag that keeps the original horizontal grab ratio.
 * `restoreOnClick` is used by the manual double-press path in the drag hook.
 */
export function useWindowRestore(
  winId: string,
  motion: WindowMotion,
  startDrag: (event: PointerEvent) => void
) {
  const pendingRestoreCleanup = React.useRef<(() => void) | null>(null)
  const toggleMaximize = useWindowStore((state) => state.toggleMaximize)
  const unsnapWindow = useWindowStore((state) => state.unsnapWindow)

  React.useEffect(() => {
    return () => {
      pendingRestoreCleanup.current?.()
    }
  }, [])

  const beginRestoreGesture = (
    pointerEvent: React.PointerEvent<HTMLDivElement>,
    mode: "maximize" | "snap",
    restoreOnClick = false
  ) => {
    pendingRestoreCleanup.current?.()
    const origin = pointerEvent.nativeEvent
    const pointerId = origin.pointerId
    const handle = pointerEvent.currentTarget
    const startX = origin.clientX
    const startY = origin.clientY
    let moved = false
    handle.setPointerCapture(pointerId)

    const cleanup = () => {
      window.removeEventListener("pointermove", onPointerMove)
      window.removeEventListener("pointerup", onPointerUp)
      window.removeEventListener("pointercancel", onPointerUp)
      window.removeEventListener("blur", onBlur)
      if (handle.hasPointerCapture(pointerId)) {
        handle.releasePointerCapture(pointerId)
      }
      pendingRestoreCleanup.current = null
    }

    const restorePlain = () => {
      cleanup()
      if (moved || !restoreOnClick) return
      if (mode === "maximize") flushSync(() => toggleMaximize(winId))
    }

    const onPointerMove = (moveEvent: PointerEvent) => {
      if (moveEvent.pointerId !== pointerId || moved) return
      if (
        Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY) < 4
      ) {
        return
      }
      moved = true
      cleanup()
      const state = useWindowStore.getState()
      const target = state.windows[winId]
      if (!target) return
      if (mode === "maximize" ? !target.maximized : !target.snapped) return
      const base: Rect = target.restore ?? {
        x: target.x,
        y: target.y,
        width: target.width,
        height: target.height,
      }
      const bounds = state.bounds
      const startLayerX = startX - bounds.left
      const startLayerY = startY - bounds.top
      // Preserve where the pointer grabbed the title bar horizontally while
      // restoring, so the window does not jump under the cursor.
      const fractionX =
        target.width > 0
          ? Math.min(1, Math.max(0, (startLayerX - target.x) / target.width))
          : 0.5
      const grabY = Math.min(
        TITLE_BAR_HEIGHT,
        Math.max(0, startLayerY - target.y)
      )
      const anchoredRect = {
        x: moveEvent.clientX - bounds.left - fractionX * base.width,
        y: moveEvent.clientY - bounds.top - grabY,
        width: base.width,
        height: base.height,
      }
      const anchored =
        mode === "maximize"
          ? clampRect(anchoredRect, bounds)
          : clampMoveRect(anchoredRect, bounds, {
              containBottom: !useDockStore.getState().autoHide,
            })
      motion.x.stop()
      motion.y.stop()
      motion.width.stop()
      motion.height.stop()
      motion.x.set(anchored.x)
      motion.y.set(anchored.y)
      motion.width.set(anchored.width)
      motion.height.set(anchored.height)
      flushSync(() => {
        if (mode === "maximize") toggleMaximize(winId, anchored)
        else unsnapWindow(winId, anchored)
      })
      startDrag(moveEvent)
    }

    const onPointerUp = (upEvent: PointerEvent) => {
      if (upEvent.pointerId !== pointerId) return
      restorePlain()
    }

    const onBlur = () => restorePlain()

    pendingRestoreCleanup.current = cleanup
    window.addEventListener("pointermove", onPointerMove)
    window.addEventListener("pointerup", onPointerUp)
    window.addEventListener("pointercancel", onPointerUp)
    window.addEventListener("blur", onBlur)
  }

  return { beginRestoreGesture }
}
