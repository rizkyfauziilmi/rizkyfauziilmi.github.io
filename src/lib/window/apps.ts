/** Identifiers for every app that can appear in the dock or window manager. */
export type AppId =
  "finder" | "browser" | "code" | "terminal" | "library" | "mail" | "music"

export type DockApp = {
  id: AppId
  label: string
}

/** Dock catalog and default window titles. */
export const APPS: DockApp[] = [
  {
    id: "finder",
    label: "Finder",
    // TODO: file explorer for portfolio sections; folders open projects, experience, and skills.
  },
  {
    id: "browser",
    label: "Browser",
  },
  {
    id: "code",
    label: "Code",
  },
  {
    id: "terminal",
    label: "Terminal",
  },
  {
    id: "library",
    label: "Library",
  },
  {
    id: "mail",
    label: "Mail",
  },
  {
    id: "music",
    label: "Music",
  },
]
