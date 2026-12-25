/** Identifiers for every app that can appear in a window. */
export type AppId =
  | "finder"
  | "browser"
  | "code"
  | "terminal"
  | "library"
  | "mail"
  | "music"
  | "settings"

/** Whether opening an app focuses its existing window or adds another. */
export type WindowInstanceMode = "single" | "multiple"

export type AppDefinition = {
  id: AppId
  label: string
  instanceMode: WindowInstanceMode
  showInDock: boolean
}

/** App catalog, default window titles, and dock visibility. */
export const APPS: AppDefinition[] = [
  {
    id: "finder",
    label: "Finder",
    instanceMode: "multiple",
    showInDock: true,
    // TODO: file explorer for portfolio sections; folders open projects, experience, and skills.
  },
  {
    id: "browser",
    label: "Browser",
    instanceMode: "multiple",
    showInDock: true,
  },
  {
    id: "code",
    label: "Code",
    instanceMode: "multiple",
    showInDock: true,
  },
  {
    id: "terminal",
    label: "Terminal",
    instanceMode: "multiple",
    showInDock: true,
  },
  {
    id: "library",
    label: "Library",
    instanceMode: "multiple",
    showInDock: true,
  },
  {
    id: "mail",
    label: "Mail",
    instanceMode: "multiple",
    showInDock: true,
  },
  {
    id: "music",
    label: "Music",
    instanceMode: "multiple",
    showInDock: true,
  },
  {
    id: "settings",
    label: "Settings",
    instanceMode: "single",
    showInDock: false,
  },
]

/** Apps rendered as items in the desktop dock. */
export const DOCK_APPS: AppDefinition[] = APPS.filter((app) => app.showInDock)
