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
    // TODO: browser window showing live project demos and case study pages.
  },
  {
    id: "terminal",
    label: "Terminal",
    icon: SquareTerminal,
    // Easter egg xterm shell rendered by DesktopLayout; commands live in lib/terminal-shell.ts.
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
