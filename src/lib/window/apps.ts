import {
  Compass,
  Folder,
  Mail,
  NotebookPen,
  SquareTerminal,
  type LucideIcon,
} from "lucide-react"

export type AppId = "finder" | "browser" | "terminal" | "notes" | "mail"

export type DockApp = {
  id: AppId
  label: string
  icon: LucideIcon
}

export const APPS: DockApp[] = [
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
    // KSE (Kyra Search Engine): fake browser over a declared-only local page network.
  },
  {
    id: "terminal",
    label: "Terminal",
    icon: SquareTerminal,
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
