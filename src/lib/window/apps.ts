/** Identifiers for every app that can appear in a window. */
export type AppId =
  | "finder"
  | "browser"
  | "code"
  | "terminal"
  | "library"
  | "games"
  | "mail"
  | "music"
  | "settings"
  | "viewer"

/** Whether opening an app focuses its existing window or adds another. */
export type WindowInstanceMode = "single" | "multiple"

export type AppDefinition = {
  id: AppId
  label: string
  instanceMode: WindowInstanceMode
  /** Whether the app is pinned to the dock by default. */
  pinToDock: boolean
  /** When true, the app window is gated behind an active Wi-Fi connection. */
  needWifi: boolean
}

/** App catalog, default window titles, and default dock pinning. */
export const APPS: AppDefinition[] = [
  {
    id: "finder",
    label: "Finder",
    instanceMode: "multiple",
    pinToDock: true,
    needWifi: false,
    // TODO: file explorer for portfolio sections; folders open projects, experience, and skills.
  },
  {
    id: "browser",
    label: "Browser",
    instanceMode: "multiple",
    pinToDock: true,
    needWifi: true,
  },
  {
    id: "code",
    label: "Code",
    instanceMode: "multiple",
    pinToDock: true,
    needWifi: false,
  },
  {
    id: "terminal",
    label: "Terminal",
    instanceMode: "multiple",
    pinToDock: true,
    needWifi: false,
  },
  {
    id: "library",
    label: "Library",
    instanceMode: "multiple",
    pinToDock: false,
    needWifi: true,
  },
  {
    id: "games",
    label: "Game Library",
    instanceMode: "multiple",
    pinToDock: false,
    needWifi: true,
  },
  {
    id: "mail",
    label: "Mail",
    instanceMode: "multiple",
    pinToDock: true,
    needWifi: false,
  },
  {
    id: "music",
    label: "Music",
    instanceMode: "multiple",
    pinToDock: false,
    needWifi: true,
  },
  {
    id: "settings",
    label: "Settings",
    instanceMode: "single",
    pinToDock: false,
    needWifi: false,
  },
  {
    id: "viewer",
    label: "Viewer",
    instanceMode: "multiple",
    pinToDock: false,
    needWifi: false,
  },
]

/** Looks up an app definition by id. */
export function getAppDefinition(appId: AppId): AppDefinition | undefined {
  return APPS.find((app) => app.id === appId)
}
