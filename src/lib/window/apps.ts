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
  /** When true, the app window is gated behind an active Wi-Fi connection. */
  needWifi: boolean
}

/** App catalog, default window titles, and dock visibility. */
export const APPS: AppDefinition[] = [
  {
    id: "finder",
    label: "Finder",
    instanceMode: "multiple",
    showInDock: true,
    needWifi: false,
    // TODO: file explorer for portfolio sections; folders open projects, experience, and skills.
  },
  {
    id: "browser",
    label: "Browser",
    instanceMode: "multiple",
    showInDock: true,
    needWifi: true,
  },
  {
    id: "code",
    label: "Code",
    instanceMode: "multiple",
    showInDock: true,
    needWifi: false,
  },
  {
    id: "terminal",
    label: "Terminal",
    instanceMode: "multiple",
    showInDock: true,
    needWifi: false,
  },
  {
    id: "library",
    label: "Library",
    instanceMode: "multiple",
    showInDock: true,
    needWifi: true,
  },
  {
    id: "mail",
    label: "Mail",
    instanceMode: "multiple",
    showInDock: true,
    needWifi: false,
  },
  {
    id: "music",
    label: "Music",
    instanceMode: "multiple",
    showInDock: true,
    needWifi: true,
  },
  {
    id: "settings",
    label: "Settings",
    instanceMode: "single",
    showInDock: false,
    needWifi: false,
  },
]

/** Looks up an app definition by id. */
export function getAppDefinition(appId: AppId): AppDefinition | undefined {
  return APPS.find((app) => app.id === appId)
}

/** Apps rendered as items in the desktop dock. */
export const DOCK_APPS: AppDefinition[] = APPS.filter((app) => app.showInDock)
