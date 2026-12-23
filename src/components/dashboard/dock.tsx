import * as React from "react"
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react"
import { Trash2, type LucideIcon } from "lucide-react"

import { APPS, type AppId } from "@/components/dashboard/apps"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"
import { rectsOverlap } from "@/lib/window-geometry"
import { cn } from "@/lib/utils"
import { useWindowStore, type AppWindow } from "@/store/windows"

const BASE_ITEM_WIDTH = 44
const MAX_ITEM_WIDTH = 68
const MAX_SCALE = MAX_ITEM_WIDTH / BASE_ITEM_WIDTH
const MAGNIFY_RANGE = 60
// Fixed dock width: fits items at max expanded width so the background never resizes.
const DOCK_WIDTH = 360
// Matches `bottom-3` on the dock wrapper.
const DOCK_BOTTOM_OFFSET = 12
const MAX_INDICATOR_DOTS = 4

type DockInstance = {
  id: string
  minimized: boolean
  focused: boolean
}

export function getDockInstances(
  windows: Record<string, AppWindow>,
  focusedId: string | null,
  appId: AppId
): DockInstance[] {
  return Object.values(windows)
    .filter((win) => win.appId === appId)
    .map((win) => ({
      id: win.id,
      minimized: win.minimized,
      focused: focusedId === win.id,
    }))
}

function DockItem({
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
        size="icon"
        aria-label={label}
        aria-pressed={onSelect ? active : undefined}
        onClick={onSelect}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
        className={cn(
          "size-11 rounded-[26%] transition-none [&_svg]:size-[46%]",
          allMinimized && "opacity-60"
        )}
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

export function Dock() {
  const mouseX = useMotionValue(Number.POSITIVE_INFINITY)
  const windows = useWindowStore((state) => state.windows)
  const focusedId = useWindowStore((state) => state.focusedId)
  const bounds = useWindowStore((state) => state.bounds)
  const cardRef = React.useRef<HTMLDivElement>(null)
  const [cardHeight, setCardHeight] = React.useState(0)
  const [viewport, setViewport] = React.useState(() => ({
    width: typeof window === "undefined" ? 1280 : window.innerWidth,
    height: typeof window === "undefined" ? 720 : window.innerHeight,
  }))

  React.useEffect(() => {
    const card = cardRef.current
    if (!card) return
    const update = () => setCardHeight(card.offsetHeight)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(card)
    return () => observer.disconnect()
  }, [])

  React.useEffect(() => {
    const update = () =>
      setViewport({ width: window.innerWidth, height: window.innerHeight })
    update()
    window.addEventListener("resize", update)
    return () => window.removeEventListener("resize", update)
  }, [])

  const dockRect = {
    x: (viewport.width - DOCK_WIDTH) / 2,
    y: viewport.height - DOCK_BOTTOM_OFFSET - cardHeight,
    width: DOCK_WIDTH,
    height: cardHeight,
  }
  const overlaps =
    cardHeight > 0 &&
    Object.values(windows).some(
      (win) =>
        !win.minimized &&
        rectsOverlap(
          {
            x: bounds.left + win.x,
            y: bounds.top + win.y,
            width: win.width,
            height: win.height,
          },
          dockRect
        )
    )
  const [peek, setPeek] = React.useState(false)
  const hidden = overlaps && !peek

  React.useEffect(() => {
    const onPointerMove = (event: PointerEvent) => {
      const nearDock =
        event.clientX >= dockRect.x - 24 &&
        event.clientX <= dockRect.x + dockRect.width + 24 &&
        event.clientY >= dockRect.y - 8
      setPeek(nearDock)
    }
    window.addEventListener("pointermove", onPointerMove)
    return () => window.removeEventListener("pointermove", onPointerMove)
  }, [dockRect.x, dockRect.y, dockRect.width])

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
