import type { AppId } from "@/lib/window/apps"

type DockWindow = {
  id: string
  appId: AppId
  minimized: boolean
}

export type DockInstance = {
  id: string
  minimized: boolean
  focused: boolean
}

export function getDockInstances(
  windows: Record<string, DockWindow>,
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
