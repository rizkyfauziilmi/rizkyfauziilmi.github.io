import * as React from "react"
import {
  AnimatePresence,
  motion,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react"
import type { LucideIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"
import type { DockInstance } from "@/lib/window/dock"
import { cn } from "@/lib/utils"

const BASE_ITEM_WIDTH = 44
const MAX_ITEM_WIDTH = 68
const MAX_SCALE = MAX_ITEM_WIDTH / BASE_ITEM_WIDTH
const MAGNIFY_RANGE = 60
const MAX_INDICATOR_DOTS = 4

/**
 * Single dock icon with distance-based magnification, tooltip, window
 * indicators, and an optional context menu for new window/quit actions.
 */
export function DockItem({
  label,
  icon: Icon,
  mouseX,
  instances = [],
  dangerous = false,
  onSelect,
  onNewWindow,
  onQuit,
}: {
  label: string
  icon: LucideIcon
  mouseX: MotionValue<number>
  instances?: DockInstance[]
  dangerous?: boolean
  onSelect?: () => void
  onNewWindow?: () => void
  onQuit?: () => void
}) {
  const ref = React.useRef<HTMLLIElement>(null)
  const [hovered, setHovered] = React.useState(false)
  const active = instances.length > 0
  const allMinimized =
    active && instances.every((instance) => instance.minimized)

  const distance = useTransform(mouseX, (value) => {
    const bounds = ref.current?.getBoundingClientRect()
    if (!bounds || !Number.isFinite(value)) return Infinity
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
      <Button
        variant={dangerous ? "tileDanger" : "tile"}
        size="dock"
        aria-label={label}
        aria-pressed={onSelect ? active : undefined}
        onClick={onSelect}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
        className={cn(allMinimized && "opacity-60")}
      >
        <Icon strokeWidth={1.75} />
      </Button>
    </motion.div>
  )

  return (
    <motion.li
      ref={ref}
      style={{ width }}
      className="relative flex h-11 shrink-0 items-end justify-center focus-within:z-10 hover:z-10"
    >
      <AnimatePresence>
        {hovered && (
          <motion.span
            initial={{ opacity: 0, y: 4, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.9 }}
            transition={{ duration: 0.15 }}
            className="pointer-events-none absolute -top-14 left-1/2 -translate-x-1/2 rounded-md bg-foreground px-2 py-1 text-xs font-medium whitespace-nowrap text-background shadow-md"
          >
            {label}
          </motion.span>
        )}
      </AnimatePresence>
      {onNewWindow && onQuit ? (
        <ContextMenu>
          <ContextMenuTrigger className="flex items-end justify-center">
            {icon}
          </ContextMenuTrigger>
          <ContextMenuContent>
            <ContextMenuItem onClick={onNewWindow}>New Window</ContextMenuItem>
            <ContextMenuItem variant="destructive" onClick={onQuit}>
              Quit
            </ContextMenuItem>
          </ContextMenuContent>
        </ContextMenu>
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
    </motion.li>
  )
}
