import * as React from "react"
import { motion, useSpring, useTransform, type MotionValue } from "motion/react"
import type { LucideIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  ApplicationsContextMenu,
  AppContextMenu,
  type ApplicationsMenuActions,
  type DockItemReorderActions,
} from "@/features/dock/components/app-context-menu"
import type { DockInstance } from "@/features/dock/lib/dock"
import {
  DOCK_ICON_METRICS,
  type DockIconSize,
} from "@/lib/window/dock-preferences"
import { cn } from "@/lib/utils"

export type { ApplicationsMenuActions, DockItemReorderActions }

const MAX_INDICATOR_DOTS = 4

/**
 * Single dock icon with distance-based magnification, tooltip, window
 * indicators, and a shared context menu for app and reorder actions.
 */
export function DockItem({
  label,
  icon: Icon,
  mouseX,
  instances = [],
  dangerous = false,
  pinned = false,
  tooltipDisabled = false,
  magnification = true,
  iconSize = "medium",
  reorder,
  applicationsMenu,
  onSelect,
  onNewWindow,
  onTogglePin,
  onQuit,
}: {
  label: string
  icon: LucideIcon
  mouseX: MotionValue<number>
  instances?: DockInstance[]
  dangerous?: boolean
  pinned?: boolean
  tooltipDisabled?: boolean
  magnification?: boolean
  iconSize?: DockIconSize
  reorder?: DockItemReorderActions
  applicationsMenu?: ApplicationsMenuActions
  onSelect?: () => void
  onNewWindow?: () => void
  onTogglePin?: () => void
  onQuit?: () => void
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  const active = instances.length > 0
  const allMinimized =
    active && instances.every((instance) => instance.minimized)
  const metrics = DOCK_ICON_METRICS[iconSize]
  const maxScale = metrics.maxWidth / metrics.baseWidth

  // `useTransform` with a compute function re-evaluates on render, so toggling
  // magnification or changing the size preset immediately updates the width
  // without subscribing to pointer changes while magnification is off.
  const distance = useTransform(() => {
    if (!magnification) return Number.POSITIVE_INFINITY
    const value = mouseX.get()
    const element = ref.current
    if (!element || !Number.isFinite(value)) return Number.POSITIVE_INFINITY
    const offsetParent = element.offsetParent as HTMLElement | null
    if (offsetParent) {
      // Use layout offsets so reorder layout animations don't feed their
      // temporary transforms back into the magnification width.
      const centerX =
        offsetParent.getBoundingClientRect().x +
        element.offsetLeft +
        element.getBoundingClientRect().width / 2
      return value - centerX
    }
    const bounds = element.getBoundingClientRect()
    return value - bounds.x - bounds.width / 2
  })
  const widthSync = useTransform(
    distance,
    [-metrics.magnifyRange, 0, metrics.magnifyRange],
    [metrics.baseWidth, metrics.maxWidth, metrics.baseWidth]
  )
  const width = useSpring(widthSync, { mass: 0.1, stiffness: 170, damping: 14 })
  const scale = useTransform(
    width,
    [metrics.baseWidth, metrics.maxWidth],
    [1, maxScale]
  )

  const icon = (
    <motion.div
      style={{ scale }}
      className="flex origin-bottom items-end justify-center"
    >
      <Tooltip disabled={tooltipDisabled}>
        <TooltipTrigger
          render={
            <Button
              variant={dangerous ? "tileDanger" : "tile"}
              size="dock"
              aria-label={label}
              aria-pressed={onSelect ? active : undefined}
              onClick={onSelect}
              style={{
                width: metrics.baseWidth,
                height: metrics.baseWidth,
              }}
              className={cn(allMinimized && "opacity-60")}
            />
          }
        >
          <Icon strokeWidth={1.75} />
        </TooltipTrigger>
        <TooltipContent side="top" sideOffset={8} className="text-xs">
          {label}
        </TooltipContent>
      </Tooltip>
    </motion.div>
  )

  const hasAppContextMenu = Boolean(
    onNewWindow || onTogglePin || reorder || (active && onQuit)
  )

  return (
    <motion.div
      ref={ref}
      style={{ width, height: metrics.baseWidth }}
      className="relative flex shrink-0 items-end justify-center focus-within:z-10 hover:z-10"
    >
      {applicationsMenu ? (
        <ApplicationsContextMenu actions={applicationsMenu}>
          {icon}
        </ApplicationsContextMenu>
      ) : hasAppContextMenu ? (
        <AppContextMenu
          hasInstances={active}
          pinned={pinned}
          onNewWindow={onNewWindow}
          onTogglePin={onTogglePin}
          onQuit={onQuit}
          reorder={reorder}
        >
          {icon}
        </AppContextMenu>
      ) : (
        icon
      )}
      {active && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-1.5 left-1/2 flex -translate-x-1/2 items-center gap-1"
        >
          {instances.slice(0, MAX_INDICATOR_DOTS).map((instance) => (
            <span
              key={instance.id}
              data-window-indicator={
                instance.minimized
                  ? "minimized"
                  : instance.focused
                    ? "focused"
                    : "visible"
              }
              className={cn(
                "size-1 rounded-full",
                instance.minimized
                  ? "border border-foreground/60 bg-transparent"
                  : instance.focused
                    ? "bg-primary"
                    : "bg-foreground/80"
              )}
            />
          ))}
          {instances.length > MAX_INDICATOR_DOTS && (
            <span className="text-[8px] leading-none font-medium text-foreground/70">
              +{instances.length - MAX_INDICATOR_DOTS}
            </span>
          )}
        </span>
      )}
    </motion.div>
  )
}
