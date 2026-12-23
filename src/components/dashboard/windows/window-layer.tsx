import * as React from "react"
import { AnimatePresence } from "motion/react"

import { cn } from "@/lib/utils"
import { useWindowStore } from "@/store/windows"

import { AppWindow } from "./app-window"

export function WindowLayer() {
  const layerRef = React.useRef<HTMLDivElement>(null)
  const windows = useWindowStore((state) => state.windows)
  const focusedId = useWindowStore((state) => state.focusedId)
  const bounds = useWindowStore((state) => state.bounds)
  const interaction = useWindowStore((state) => state.interaction)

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
        {visible.map((win) => (
          <AppWindow
            key={win.id}
            win={win}
            bounds={bounds}
            focused={focusedId === win.id}
            interacting={interaction?.id === win.id}
            interactionCursor={interaction?.cursor}
          />
        ))}
      </AnimatePresence>
    </div>
  )
}
