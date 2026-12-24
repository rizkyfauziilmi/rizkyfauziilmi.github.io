import * as React from "react"
import { AnimatePresence, motion } from "motion/react"

import { AppWindow } from "@/features/window-manager/components/app-window"
import { snapRect } from "@/lib/window/window-geometry"
import { cn } from "@/lib/utils"
import {
  useWindowStore,
  type AppWindow as AppWindowState,
} from "@/store/windows"

type WindowLayerProps = {
  renderApp?: (win: AppWindowState, focused: boolean) => React.ReactNode
}

/**
 * Renders visible windows in z-order above the desktop background.
 * Keeps desktop bounds synced with the layer element, locks body selection
 * during drag/resize interactions, and draws the active snap preview.
 */
export function WindowLayer({ renderApp }: WindowLayerProps = {}) {
  const layerRef = React.useRef<HTMLDivElement>(null)
  const windows = useWindowStore((state) => state.windows)
  const focusedId = useWindowStore((state) => state.focusedId)
  const bounds = useWindowStore((state) => state.bounds)
  const interaction = useWindowStore((state) => state.interaction)
  const snapPreview = useWindowStore((state) => state.snapPreview)

  React.useEffect(() => {
    const layer = layerRef.current
    if (!layer) return
    const update = () => {
      const rect = layer.getBoundingClientRect()
      useWindowStore.getState().setBounds({
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
      })
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(layer)
    window.addEventListener("resize", update)
    return () => {
      observer.disconnect()
      window.removeEventListener("resize", update)
    }
  }, [])

  React.useEffect(() => {
    if (!interaction) return
    const previousUserSelect = document.body.style.userSelect
    const previousCursor = document.body.style.cursor
    document.body.style.userSelect = "none"
    document.body.style.cursor = interaction.cursor
    return () => {
      document.body.style.userSelect = previousUserSelect
      document.body.style.cursor = previousCursor
    }
  }, [interaction])

  const visible = Object.values(windows).filter((win) => !win.minimized)
  const previewRect = snapPreview ? snapRect(snapPreview.zone, bounds) : null

  return (
    <div
      ref={layerRef}
      data-window-layer
      style={interaction ? { cursor: interaction.cursor } : undefined}
      className={cn(
        "absolute inset-0 isolate overflow-hidden",
        interaction && "select-none"
      )}
    >
      <AnimatePresence>
        {visible.map((win) => {
          const focused = focusedId === win.id
          return (
            <AppWindow
              key={win.id}
              win={win}
              bounds={bounds}
              focused={focused}
              interacting={interaction?.id === win.id}
              interactionCursor={interaction?.cursor}
            >
              {renderApp?.(win, focused)}
            </AppWindow>
          )
        })}
      </AnimatePresence>
      {previewRect && (
        <motion.div
          aria-hidden="true"
          data-snap-preview
          initial={false}
          animate={{
            x: previewRect.x,
            y: previewRect.y,
            width: previewRect.width,
            height: previewRect.height,
          }}
          transition={{ duration: 0.12, ease: "easeOut" }}
          style={{ zIndex: 9999 }}
          className="pointer-events-none absolute top-0 left-0 rounded-lg border-2 border-primary/60 bg-primary/15"
        />
      )}
    </div>
  )
}
