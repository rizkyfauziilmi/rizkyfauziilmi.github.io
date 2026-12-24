import * as React from "react"

import { TerminalSurface } from "@/components/terminal-surface"
import { useTheme } from "@/features/theme/hooks/use-theme"
import { getUser } from "@/lib/session/session"
import type { TerminalEffect } from "@/lib/terminal/terminal-shell"
import { useSessionStore } from "@/store/session"
import { useWindowStore } from "@/store/windows"

type CodeTerminalProps = {
  sessionId: string
  label: string
  focused: boolean
  onClose: () => void
}

/**
 * Embedded terminal pane for a Code window. Each pane maps to its own terminal
 * store session, shares the global terminal store, and closes its pane on
 * `exit` instead of closing the Code window.
 */
export function CodeTerminal({
  sessionId,
  label,
  focused,
  onClose,
}: CodeTerminalProps) {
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
          onClose()
          break
      }
    },
    [onClose, setTheme]
  )

  return (
    <TerminalSurface
      sessionId={sessionId}
      username={username}
      focused={focused}
      onEffect={handleEffect}
      ariaLabel={label}
    />
  )
}
