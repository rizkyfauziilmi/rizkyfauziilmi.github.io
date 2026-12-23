import * as React from "react"
import { motion, useMotionValue } from "motion/react"
import { Trash2 } from "lucide-react"

import { Card } from "@/components/ui/card"
import { DockItem } from "@/features/dock/components/dock-item"
import {
  DOCK_WIDTH,
  useDockVisibility,
} from "@/features/dock/hooks/use-dock-visibility"
import { APPS } from "@/lib/apps"
import { getDockInstances } from "@/lib/dock"
import { cn } from "@/lib/utils"
import { useWindowStore } from "@/store/windows"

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
        style={{ width: DOCK_WIDTH }}
        onMouseMove={(event) => {
          if (!hidden) mouseX.set(event.clientX)
        }}
        onMouseLeave={() => mouseX.set(Number.POSITIVE_INFINITY)}
        aria-hidden={hidden}
        inert={hidden}
        className={cn(
          "flex-row items-end justify-center overflow-visible rounded-2xl bg-card/70 px-2 pt-2.5 pb-3 shadow-2xl ring-1 ring-foreground/10 backdrop-blur-xl backdrop-saturate-150",
          hidden ? "pointer-events-none" : "pointer-events-auto"
        )}
      >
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
                icon={app.icon}
                mouseX={mouseX}
                instances={instances}
                onSelect={() =>
                  useWindowStore.getState().toggleAppMinimize(app.id)
                }
                onNewWindow={() => useWindowStore.getState().openWindow(app.id)}
                onQuit={() => useWindowStore.getState().quitApp(app.id)}
              />
            )
          })}
          <li
            aria-hidden="true"
            className="mx-1 mb-1 h-10 w-px self-end bg-foreground/10"
          />
          <DockItem label="Trash" icon={Trash2} mouseX={mouseX} dangerous />
        </ul>
      </Card>
    </motion.div>
  )
}
