import * as React from "react"
import { motion } from "motion/react"

import { AppIcon } from "@/components/app-icon"
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { WindowControls } from "@/features/window-manager/components/window-controls"
import { WindowResizeHandles } from "@/features/window-manager/components/window-resize-handles"
import { useWindowDrag } from "@/features/window-manager/hooks/use-window-drag"
import { useWindowMotion } from "@/features/window-manager/hooks/use-window-motion"
import { useWindowResize } from "@/features/window-manager/hooks/use-window-resize"
import {
  MIN_VISIBLE_WIDTH,
  TITLE_BAR_HEIGHT,
  type Bounds,
} from "@/lib/window/window-geometry"
import { cn } from "@/lib/utils"
import { useDockStore } from "@/store/dock"
import {
  useWindowStore,
  type AppWindow as AppWindowState,
} from "@/store/windows"

type AppWindowProps = {
  win: AppWindowState
  bounds: Bounds
  focused: boolean
  interacting: boolean
  interactionCursor?: string
  children?: React.ReactNode
}

/**
 * Motion-driven window frame with a draggable title bar, window controls,
 * resize handles, and disabled pointer events in the content while interacting.
 */
export function AppWindow({
  win,
  bounds,
  focused,
  interacting,
  interactionCursor,
  children,
}: AppWindowProps) {
  const motionValues = useWindowMotion(win)
  const {
    dragControls,
    handleTitlePointerDown,
    handleTitleDoubleClick,
    handleDragStart,
    handleDrag,
    handleDragEnd,
  } = useWindowDrag(win, motionValues)
  const { startResize } = useWindowResize(win, motionValues)

  const closeWindow = useWindowStore((state) => state.closeWindow)
  const minimizeWindow = useWindowStore((state) => state.minimizeWindow)
  const toggleMaximize = useWindowStore((state) => state.toggleMaximize)
  const containBottom = useDockStore((state) => !state.autoHide)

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
          bounds.height -
            (containBottom
              ? win.height
              : Math.min(TITLE_BAR_HEIGHT, win.height))
        ),
      }}
      onDragStart={handleDragStart}
      onDrag={(_event, info) => handleDrag(info.point)}
      onDragEnd={(_event, info) => handleDragEnd(info.point)}
      onPointerDownCapture={() => useWindowStore.getState().focusWindow(win.id)}
      style={{
        x: motionValues.x,
        y: motionValues.y,
        width: motionValues.width,
        height: motionValues.height,
        zIndex: win.zIndex,
      }}
      className={cn(
        "absolute top-0 left-0 flex flex-col overflow-hidden rounded-xl bg-card text-card-foreground",
        focused ? "shadow-2xl" : "shadow-xl"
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
          <AppIcon
            appId={win.appId}
            size={14}
            strokeWidth={2}
            className="shrink-0"
          />
          <span className="truncate text-left text-xs font-medium select-none">
            {win.title}
          </span>
        </div>
        <WindowControls
          maximized={win.maximized}
          onMinimize={() => minimizeWindow(win.id)}
          onMaximize={() => toggleMaximize(win.id)}
          onClose={() => closeWindow(win.id)}
        />
      </div>

      {children ? (
        <div
          className={cn(
            "min-h-0 flex-1 overflow-hidden",
            interacting && "pointer-events-none"
          )}
        >
          {children}
        </div>
      ) : (
        <Empty
          className={cn(
            "min-h-0 flex-1 border-0 bg-background/50 p-6",
            interacting && "pointer-events-none"
          )}
        >
          <EmptyHeader>
            <EmptyTitle className="text-lg font-medium text-muted-foreground">
              {win.title}
            </EmptyTitle>
          </EmptyHeader>
        </Empty>
      )}

      {!win.maximized && <WindowResizeHandles onResizeStart={startResize} />}

      <span
        aria-hidden="true"
        data-slot="window-focus-ring"
        className={cn(
          "pointer-events-none absolute inset-0 z-50 rounded-xl ring-1 ring-inset",
          focused ? "ring-primary/40" : "ring-foreground/10"
        )}
      />
    </motion.div>
  )
}
