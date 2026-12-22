import * as React from "react"
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react"
import {
  Compass,
  Folder,
  Mail,
  NotebookPen,
  SquareTerminal,
  Trash2,
  type LucideIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"

const BASE_ITEM_WIDTH = 44
const MAX_ITEM_WIDTH = 68
const MAX_SCALE = MAX_ITEM_WIDTH / BASE_ITEM_WIDTH
const MAGNIFY_RANGE = 60
// Fixed dock width: fits items at max expanded width so the background never resizes.
const DOCK_WIDTH = 360

type DockApp = {
  id: string
  label: string
  icon: LucideIcon
}

const APPS: DockApp[] = [
  {
    id: "finder",
    label: "Finder",
    icon: Folder,
    // TODO: file explorer for portfolio sections; folders open projects, experience, and skills.
  },
  {
    id: "browser",
    label: "Browser",
    icon: Compass,
    // TODO: browser window showing live project demos and case study pages.
  },
  {
    id: "terminal",
    label: "Terminal",
    icon: SquareTerminal,
    // TODO: interactive CLI for about, skills, projects, and contact commands.
  },
  {
    id: "notes",
    label: "Notes",
    icon: NotebookPen,
    // TODO: notes app with bio, work history, and short write-ups.
  },
  {
    id: "mail",
    label: "Mail",
    icon: Mail,
    // TODO: contact app with email form and social links.
  },
]

function DockItem({
  label,
  icon: Icon,
  mouseX,
  active = false,
  dangerous = false,
  onSelect,
}: {
  label: string
  icon: LucideIcon
  mouseX: MotionValue<number>
  active?: boolean
  dangerous?: boolean
  onSelect?: () => void
}) {
  const ref = React.useRef<HTMLLIElement>(null)
  const [hovered, setHovered] = React.useState(false)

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
          className="size-11 rounded-[26%] transition-none [&_svg]:size-[46%]"
        >
          <Icon strokeWidth={1.75} />
        </Button>
      </motion.div>
      {active && (
        <span className="pointer-events-none absolute -bottom-1.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-foreground/80" />
      )}
    </motion.li>
  )
}

export function Dock() {
  const mouseX = useMotionValue(Number.POSITIVE_INFINITY)
  const [activeApp, setActiveApp] = React.useState("finder")

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 24 }}
      className="pointer-events-none fixed inset-x-0 bottom-3 z-40 flex justify-center px-3"
    >
      <Card
        style={{ width: DOCK_WIDTH }}
        onMouseMove={(event) => mouseX.set(event.clientX)}
        onMouseLeave={() => mouseX.set(Number.POSITIVE_INFINITY)}
        className="pointer-events-auto flex-row items-end justify-center overflow-visible rounded-2xl bg-card/70 px-2 pt-2.5 pb-3 shadow-2xl ring-1 ring-foreground/10 backdrop-blur-xl backdrop-saturate-150"
      >
        <ul
          aria-label="Dock"
          className="flex items-end gap-1.5"
          onMouseLeave={() => mouseX.set(Number.POSITIVE_INFINITY)}
        >
          {APPS.map((app) => (
            <DockItem
              key={app.id}
              label={app.label}
              icon={app.icon}
              mouseX={mouseX}
              active={app.id === activeApp}
              onSelect={() => setActiveApp(app.id)}
            />
          ))}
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
