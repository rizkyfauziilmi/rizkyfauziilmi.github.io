import * as React from "react"
import { flushSync } from "react-dom"
import { motion, useDragControls, useMotionValue } from "motion/react"
import { Copy, Minus, Square, X } from "lucide-react"

import { APPS } from "@/components/dashboard/apps"
import {
  MIN_VISIBLE_WIDTH,
  TITLE_BAR_HEIGHT,
  clampMoveRect,
  clampRect,
  detectSnapZone,
  resizeRect,
  type Bounds,
  type Rect,
  type ResizeDirection,
} from "@/lib/window-geometry"
import {
  useWindowStore,
  type AppWindow as AppWindowState,
} from "@/store/windows"
import { cn } from "@/lib/utils"

const RESIZE_CURSORS: Record<ResizeDirection, string> = {
  n: "ns-resize",
  s: "ns-resize",
  e: "ew-resize",
  w: "ew-resize",
  ne: "nesw-resize",
  sw: "nesw-resize",
  nw: "nwse-resize",
  se: "nwse-resize",
}

const RESIZE_HANDLES: { direction: ResizeDirection; className: string }[] = [
  { direction: "n", className: "inset-x-2 top-0 z-10 h-1.5 cursor-ns-resize" },
  {
    direction: "s",
    className: "inset-x-2 bottom-0 z-10 h-1.5 cursor-ns-resize",
  },
  { direction: "w", className: "inset-y-2 left-0 z-10 w-1.5 cursor-ew-resize" },
  {
    direction: "e",
    className: "inset-y-2 right-0 z-10 w-1.5 cursor-ew-resize",
  },
  {
    direction: "nw",
    className: "top-0 left-0 z-20 size-2.5 cursor-nwse-resize",
  },
  {
    direction: "ne",
    className: "top-0 right-0 z-20 size-2.5 cursor-nesw-resize",
  },
  {
    direction: "sw",
    className: "bottom-0 left-0 z-20 size-2.5 cursor-nesw-resize",
  },
  {
    direction: "se",
    className: "right-0 bottom-0 z-20 size-2.5 cursor-nwse-resize",
  },
]

type AppWindowProps = {
  win: AppWindowState
  bounds: Bounds
  focused: boolean
  interacting: boolean
  interactionCursor?: string
}

export function AppWindow({
  win,
  bounds,
  focused,
  interacting,
  interactionCursor,
}: AppWindowProps) {
  const dragControls = useDragControls()
  const x = useMotionValue(win.x)
  const y = useMotionValue(win.y)
  const width = useMotionValue(win.width)
  const height = useMotionValue(win.height)

  const dragRaf = React.useRef(0)
  const dragPoint = React.useRef<{ x: number; y: number } | null>(null)
  const cleanupPointer = React.useRef<(() => void) | null>(null)
  const lastTitlePress = React.useRef<{
    time: number
    x: number
    y: number
  } | null>(null)
  const suppressTitleDoubleClick = React.useRef(false)
  const suppressTimer = React.useRef(0)
  const pendingRestoreCleanup = React.useRef<(() => void) | null>(null)
  const titleDragMoved = React.useRef(false)

  const focusWindow = useWindowStore((state) => state.focusWindow)
  const closeWindow = useWindowStore((state) => state.closeWindow)
  const minimizeWindow = useWindowStore((state) => state.minimizeWindow)
  const toggleMaximize = useWindowStore((state) => state.toggleMaximize)
  const unsnapWindow = useWindowStore((state) => state.unsnapWindow)

  // Stop drag inertia animations so programmatic moves (maximize, clamp) stick.
  React.useEffect(() => {
    if (x.get() !== win.x) {
      x.stop()
      x.set(win.x)
    }
    if (y.get() !== win.y) {
      y.stop()
      y.set(win.y)
    }
    if (width.get() !== win.width) {
      width.stop()
      width.set(win.width)
    }
    if (height.get() !== win.height) {
      height.stop()
      height.set(win.height)
    }
  }, [win.x, win.y, win.width, win.height, x, y, width, height])

  React.useEffect(() => {
    return () => {
      if (dragRaf.current) cancelAnimationFrame(dragRaf.current)
      window.clearTimeout(suppressTimer.current)
      pendingRestoreCleanup.current?.()
      cleanupPointer.current?.()
      const state = useWindowStore.getState()
      if (state.interaction?.id === win.id) state.endInteraction(win.id)
    }
  }, [win.id])

  const beginRestoreGesture = (
    pointerEvent: React.PointerEvent<HTMLDivElement>,
    mode: "maximize" | "snap",
    restoreOnClick = false
  ) => {
    pendingRestoreCleanup.current?.()
    const origin = pointerEvent.nativeEvent
    const pointerId = origin.pointerId
    const startX = origin.clientX
    const startY = origin.clientY
    const winId = win.id
    let moved = false

    const cleanup = () => {
      window.removeEventListener("pointermove", onPointerMove)
      window.removeEventListener("pointerup", onPointerUp)
      window.removeEventListener("pointercancel", onPointerUp)
      window.removeEventListener("blur", onBlur)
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
          : clampMoveRect(anchoredRect, bounds)
      x.stop()
      y.stop()
      width.stop()
      height.stop()
      x.set(anchored.x)
      y.set(anchored.y)
      width.set(anchored.width)
      height.set(anchored.height)
      flushSync(() => {
        if (mode === "maximize") toggleMaximize(winId, anchored)
        else unsnapWindow(winId, anchored)
      })
      dragControls.start(moveEvent)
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

  const handleTitlePointerDown = (
    event: React.PointerEvent<HTMLDivElement>
  ) => {
    if (event.button !== 0) return
    if ((event.target as HTMLElement).closest("[data-window-control]")) return
    const now = Date.now()
    const last = lastTitlePress.current
    const isDoublePress =
      last !== null &&
      now - last.time < 400 &&
      Math.abs(event.clientX - last.x) < 6 &&
      Math.abs(event.clientY - last.y) < 6
    lastTitlePress.current = { time: now, x: event.clientX, y: event.clientY }
    if (win.maximized) {
      if (isDoublePress) {
        suppressTitleDoubleClick.current = true
        window.clearTimeout(suppressTimer.current)
        suppressTimer.current = window.setTimeout(() => {
          suppressTitleDoubleClick.current = false
        }, 500)
      } else {
        titleDragMoved.current = false
      }
      focusWindow(win.id)
      beginRestoreGesture(event, "maximize", isDoublePress)
      return
    }
    if (win.snapped) {
      if (!isDoublePress) titleDragMoved.current = false
      focusWindow(win.id)
      beginRestoreGesture(event, "snap")
      return
    }
    if (!isDoublePress) titleDragMoved.current = false
    focusWindow(win.id)
    dragControls.start(event)
  }

  const handleTitleDoubleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("[data-window-control]")) return
    if (suppressTitleDoubleClick.current) {
      suppressTitleDoubleClick.current = false
      titleDragMoved.current = false
      return
    }
    if (titleDragMoved.current) {
      titleDragMoved.current = false
      return
    }
    toggleMaximize(win.id)
  }

  const handleDragStart = () => {
    titleDragMoved.current = true
    useWindowStore.getState().beginInteraction(win.id, "grabbing")
  }

  const handleDrag = (point: { x: number; y: number }) => {
    dragPoint.current = point
    if (dragRaf.current) return
    dragRaf.current = requestAnimationFrame(() => {
      dragRaf.current = 0
      const state = useWindowStore.getState()
      state.moveWindow(win.id, x.get(), y.get())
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
      state.moveWindow(win.id, x.get(), y.get())
    }
    state.endInteraction(win.id)
  }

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

      function cleanup() {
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
        cleanup()
        useWindowStore.getState().endInteraction(win.id)
      }

      function onMove(moveEvent: PointerEvent) {
        if (moveEvent.pointerId !== pointerId) return
        const state = useWindowStore.getState()
        const rect = resizeRect(
          startRect,
          direction,
          moveEvent.clientX - startClientX,
          moveEvent.clientY - startClientY,
          state.bounds
        )
        state.resizeWindow(win.id, rect, direction)
        const applied = useWindowStore.getState().windows[win.id] ?? rect
        x.set(applied.x)
        y.set(applied.y)
        width.set(applied.width)
        height.set(applied.height)
      }

      cleanupPointer.current = finish
      handle.addEventListener("pointermove", onMove)
      handle.addEventListener("pointerup", finish)
      handle.addEventListener("pointercancel", finish)
      window.addEventListener("blur", finish)
    }

  const AppIcon = APPS.find((app) => app.id === win.appId)?.icon

  return (
    <motion.div
      role="dialog"
      aria-label={win.title}
      data-window-id={win.id}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.94 }}
      transition={{ duration: 0.15 }}
      drag={!win.maximized}
      dragListener={false}
      dragControls={dragControls}
      dragMomentum={false}
      dragElastic={0}
      dragConstraints={{
        left: -(win.width - Math.min(MIN_VISIBLE_WIDTH, win.width)),
        top: 0,
        right: Math.max(
          0,
          bounds.width - Math.min(MIN_VISIBLE_WIDTH, win.width)
        ),
        bottom: Math.max(
          0,
          bounds.height - Math.min(TITLE_BAR_HEIGHT, win.height)
        ),
      }}
      onDragStart={handleDragStart}
      onDrag={(_event, info) => handleDrag(info.point)}
      onDragEnd={(_event, info) => handleDragEnd(info.point)}
      onPointerDownCapture={() => focusWindow(win.id)}
      style={{ x, y, width, height, zIndex: win.zIndex }}
      className={cn(
        "absolute top-0 left-0 flex flex-col overflow-hidden rounded-xl bg-card text-card-foreground",
        focused
          ? "shadow-2xl outline-1 -outline-offset-1 outline-primary/40"
          : "shadow-xl outline-1 -outline-offset-1 outline-foreground/10"
      )}
    >
      <div
        onPointerDown={handleTitlePointerDown}
        onDoubleClick={handleTitleDoubleClick}
        style={interacting ? { cursor: interactionCursor } : undefined}
        className={cn(
          "flex h-10 shrink-0 touch-none items-center gap-2 border-b border-border/60 bg-card px-3 select-none",
          !interacting && (win.maximized ? "cursor-default" : "cursor-grab")
        )}
      >
        <div
          className={cn(
            "pointer-events-none flex min-w-0 flex-1 items-center gap-2",
            focused ? "text-foreground" : "text-muted-foreground"
          )}
        >
          {AppIcon && (
            <AppIcon size={14} strokeWidth={2} className="shrink-0" />
          )}
          <span className="truncate text-left text-xs font-medium select-none">
            {win.title}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            data-window-control
            aria-label="Minimize"
            onClick={() => minimizeWindow(win.id)}
            onPointerDown={(event) => event.stopPropagation()}
            onDoubleClick={(event) => event.stopPropagation()}
            className="inline-flex size-6 cursor-pointer items-center justify-center rounded-md text-primary transition-colors select-none hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
          >
            <Minus size={12} strokeWidth={2} />
          </button>
          <button
            type="button"
            data-window-control
            aria-label={win.maximized ? "Restore" : "Maximize"}
            onClick={() => toggleMaximize(win.id)}
            onPointerDown={(event) => event.stopPropagation()}
            onDoubleClick={(event) => event.stopPropagation()}
            className="inline-flex size-6 cursor-pointer items-center justify-center rounded-md text-primary transition-colors select-none hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
          >
            {win.maximized ? (
              <Copy size={12} strokeWidth={2} />
            ) : (
              <Square size={12} strokeWidth={2} />
            )}
          </button>
          <button
            type="button"
            data-window-control
            aria-label="Close"
            onClick={() => closeWindow(win.id)}
            onPointerDown={(event) => event.stopPropagation()}
            onDoubleClick={(event) => event.stopPropagation()}
            className="inline-flex size-6 cursor-pointer items-center justify-center rounded-md text-primary transition-colors select-none hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
          >
            <X size={12} strokeWidth={2} />
          </button>
        </div>
      </div>

      <div
        className={cn(
          "flex min-h-0 flex-1 items-center justify-center bg-background/50 p-6",
          interacting && "pointer-events-none"
        )}
      >
        <span className="text-center text-lg font-medium text-muted-foreground">
          {win.title}
        </span>
      </div>

      {!win.maximized &&
        RESIZE_HANDLES.map((handle) => (
          <div
            key={handle.direction}
            aria-hidden="true"
            onPointerDown={startResize(handle.direction)}
            className={cn("absolute touch-none", handle.className)}
          />
        ))}
    </motion.div>
  )
}
