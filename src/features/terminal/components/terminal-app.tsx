import * as React from "react"

import { TerminalSurface } from "@/components/terminal-surface"
import { useTheme } from "@/features/theme/hooks/use-theme"
import { getUser } from "@/lib/session/session"
import type { TerminalEffect } from "@/lib/terminal/terminal-shell"
import { useSessionStore } from "@/store/session"
import { useWindowStore } from "@/store/windows"

type TerminalAppProps = {
  windowId: string
  focused: boolean
}

/**
 * Lazy-loaded terminal window. Translates shell effects (open app, theme,
 * close window) into store/theme actions and hosts the shared xterm surface.
 */
export function TerminalApp({ windowId, focused }: TerminalAppProps) {
  const { setTheme } = useTheme()
  const activeUserId = useSessionStore((state) => state.activeUserId)
  const username = getUser(activeUserId).username

  const handleEffect = React.useCallback(
    (effect: TerminalEffect) => {
      switch (effect.type) {
        case "openApp":
          useWindowStore.getState().openWindow(effect.appId)
          break
        case "setTheme":
          setTheme(effect.theme)
          break
        case "closeWindow":
          useWindowStore.getState().closeWindow(windowId)
          break
      }
    },
    [setTheme, windowId]
  )

  return (
    <TerminalSurface
      sessionId={windowId}
      username={username}
      focused={focused}
      onEffect={handleEffect}
    />
  )
}
