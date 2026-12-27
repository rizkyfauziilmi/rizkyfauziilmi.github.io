import * as React from "react"
import { motion, Reorder, useMotionValue, useReducedMotion } from "motion/react"
import { Trash2 } from "lucide-react"

import { getAppIcon } from "@/components/app-icon"
import { Card } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { TooltipProvider } from "@/components/ui/tooltip"
import { DockItem } from "@/features/dock/components/dock-item"
import { useDockReorder } from "@/features/dock/hooks/use-dock-reorder"
import { useDockVisibility } from "@/features/dock/hooks/use-dock-visibility"
import { getDockInstances } from "@/features/dock/lib/dock"
import { cn } from "@/lib/utils"
import { useWindowStore } from "@/store/windows"

/**
 * Desktop dock with pointer-proximity magnification and persisted app
 * reordering. Hides when windows overlap it and stays locked visible while an
 * app is being dragged.
 */
export function Dock() {
  const mouseX = useMotionValue(Number.POSITIVE_INFINITY)
  const windows = useWindowStore((state) => state.windows)
  const focusedId = useWindowStore((state) => state.focusedId)
  const bounds = useWindowStore((state) => state.bounds)
  const reduceMotion = useReducedMotion()
  const {
    apps,
    appIds,
    isDragging,
    announcement,
    canReset,
    startDrag,
    updateDrag,
    finishDrag,
    moveApp,
    resetOrder,
  } = useDockReorder()
  const { cardRef, hidden } = useDockVisibility(windows, bounds, isDragging)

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
        onMouseMove={(event) => {
          if (!hidden && !isDragging) mouseX.set(event.clientX)
        }}
        onMouseLeave={() => mouseX.set(Number.POSITIVE_INFINITY)}
        aria-hidden={hidden}
        inert={hidden}
        className={cn(
          "w-fit",
          hidden ? "pointer-events-none" : "pointer-events-auto"
        )}
      >
        <TooltipProvider>
          <Reorder.Group
            as="ul"
            axis="x"
            values={appIds}
            onReorder={updateDrag}
            aria-label="Dock"
            className="flex items-end gap-1.5"
            onMouseLeave={() => mouseX.set(Number.POSITIVE_INFINITY)}
          >
            {apps.map((app, index) => (
              <Reorder.Item
                key={app.id}
                value={app.id}
                as="li"
                tabIndex={-1}
                data-dock-app={app.id}
                onDragStart={() => {
                  startDrag(app.id)
                  mouseX.set(Number.POSITIVE_INFINITY)
                }}
                onDragEnd={(event) =>
                  finishDrag(app.id, event.type === "pointercancel")
                }
                whileDrag={
                  reduceMotion ? undefined : { scale: 1.06, zIndex: 30 }
                }
                transition={reduceMotion ? { duration: 0 } : undefined}
                style={{ originY: 1 }}
                className="flex cursor-grab items-end justify-center active:cursor-grabbing"
              >
                <DockItem
                  label={app.label}
                  icon={getAppIcon(app.id)}
                  mouseX={mouseX}
                  instances={getDockInstances(windows, focusedId, app.id)}
                  reorder={{
                    canMoveLeft: index > 0,
                    canMoveRight: index < appIds.length - 1,
                    canReset,
                    onMoveLeft: () => moveApp(app.id, index - 1),
                    onMoveRight: () => moveApp(app.id, index + 1),
                    onResetOrder: resetOrder,
                  }}
                  onSelect={() =>
                    useWindowStore.getState().toggleAppMinimize(app.id)
                  }
                  onNewWindow={() =>
                    useWindowStore.getState().openWindow(app.id)
                  }
                  onQuit={() => useWindowStore.getState().quitApp(app.id)}
                />
              </Reorder.Item>
            ))}
            <li aria-hidden="true" className="mx-1 mb-1 self-end">
              <Separator
                orientation="vertical"
                className="h-10 bg-foreground/10"
              />
            </li>
            <li className="flex items-end justify-center">
              <DockItem label="Trash" icon={Trash2} mouseX={mouseX} dangerous />
            </li>
          </Reorder.Group>
          <span role="status" aria-live="polite" className="sr-only">
            {announcement}
          </span>
        </TooltipProvider>
      </Card>
    </motion.div>
  )
}
