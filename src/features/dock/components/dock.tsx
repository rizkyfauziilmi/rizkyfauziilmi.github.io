import * as React from "react"
import { motion, useMotionValue } from "motion/react"
import { Trash2 } from "lucide-react"

import { getAppIcon } from "@/components/app-icon"
import { Card } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { TooltipProvider } from "@/components/ui/tooltip"
import { DockItem } from "@/features/dock/components/dock-item"
import {
  DOCK_WIDTH,
  useDockVisibility,
} from "@/features/dock/hooks/use-dock-visibility"
import { APPS } from "@/lib/window/apps"
import { getDockInstances } from "@/features/dock/lib/dock"
import { cn } from "@/lib/utils"
import { useWindowStore } from "@/store/windows"

/**
 * Desktop dock with pointer-proximity magnification. Hides when windows
 * overlap it and resets proximity hover after hiding.
 */
export function Dock() {
  const mouseX = useMotionValue(Number.POSITIVE_INFINITY)
  const windows = useWindowStore((state) => state.windows)
  const focusedId = useWindowStore((state) => state.focusedId)
  const bounds = useWindowStore((state) => state.bounds)
  const { cardRef, hidden } = useDockVisibility(windows, bounds)

  React.useEffect(() => {
    if (hidden) mouseX.set(Number.POSITIVE_INFINITY)
  }, [hidden, mouseX])

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: hidden ? 0 : 1, y: hidden ? 96 : 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 24 }}
      className="pointer-events-none fixed inset-x-0 bottom-3 z-40 flex justify-center px-3"
    >
      <Card
        ref={cardRef}
        variant="dock"
        style={{ width: DOCK_WIDTH }}
        onMouseMove={(event) => {
          if (!hidden) mouseX.set(event.clientX)
        }}
        onMouseLeave={() => mouseX.set(Number.POSITIVE_INFINITY)}
        aria-hidden={hidden}
        inert={hidden}
        className={cn(hidden ? "pointer-events-none" : "pointer-events-auto")}
      >
        <TooltipProvider>
          <ul
            aria-label="Dock"
            className="flex items-end gap-1.5"
            onMouseLeave={() => mouseX.set(Number.POSITIVE_INFINITY)}
          >
            {APPS.map((app) => {
              const instances = getDockInstances(windows, focusedId, app.id)
              return (
                <DockItem
                  key={app.id}
                  label={app.label}
                  icon={getAppIcon(app.id)}
                  mouseX={mouseX}
                  instances={instances}
                  onSelect={() =>
                    useWindowStore.getState().toggleAppMinimize(app.id)
                  }
                  onNewWindow={() =>
                    useWindowStore.getState().openWindow(app.id)
                  }
                  onQuit={() => useWindowStore.getState().quitApp(app.id)}
                />
              )
            })}
            <li aria-hidden="true" className="mx-1 mb-1 self-end">
              <Separator
                orientation="vertical"
                className="h-10 bg-foreground/10"
              />
            </li>
            <DockItem label="Trash" icon={Trash2} mouseX={mouseX} dangerous />
          </ul>
        </TooltipProvider>
      </Card>
    </motion.div>
  )
}
