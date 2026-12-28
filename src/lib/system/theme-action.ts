import type { ResolvedTheme } from "@/lib/system/theme"

type ThemeActionListener = (resolvedTheme: ResolvedTheme) => void

const listeners = new Set<ThemeActionListener>()

/** Subscribes to explicit user theme changes that altered `resolvedTheme`. */
export function subscribeThemeAction(listener: ThemeActionListener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Notifies OSD consumers of an explicit user theme change. */
export function notifyThemeAction(resolvedTheme: ResolvedTheme) {
  for (const listener of listeners) listener(resolvedTheme)
}
