/** Identifiers for every app that can appear in the dock or window manager. */
export type AppId =
  "finder" | "browser" | "code" | "terminal" | "notes" | "mail"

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
    id: "notes",
    label: "Notes",
    // TODO: notes app with bio, work history, and short write-ups.
  },
  {
    id: "mail",
    label: "Mail",
  },
]
