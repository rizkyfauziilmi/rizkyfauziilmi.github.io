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
import { cn } from "@/lib/utils"

export type { ApplicationsMenuActions, DockItemReorderActions }

const BASE_ITEM_WIDTH = 44
const MAX_ITEM_WIDTH = 68
const MAX_SCALE = MAX_ITEM_WIDTH / BASE_ITEM_WIDTH
const MAGNIFY_RANGE = 60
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

  const distance = useTransform(mouseX, (value) => {
    const element = ref.current
    if (!element || !Number.isFinite(value)) return Infinity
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
    [-MAGNIFY_RANGE, 0, MAGNIFY_RANGE],
    [BASE_ITEM_WIDTH, MAX_ITEM_WIDTH, BASE_ITEM_WIDTH]
  )
  const width = useSpring(widthSync, { mass: 0.1, stiffness: 170, damping: 14 })
  const scale = useTransform(
    width,
    [BASE_ITEM_WIDTH, MAX_ITEM_WIDTH],
    [1, MAX_SCALE]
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
      style={{ width }}
      className="relative flex h-11 shrink-0 items-end justify-center focus-within:z-10 hover:z-10"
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
