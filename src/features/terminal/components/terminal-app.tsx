import "@xterm/xterm/css/xterm.css"
import * as React from "react"

import { useTheme } from "@/features/theme/hooks/use-theme"
import { useXterm } from "@/features/terminal/hooks/use-xterm"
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
 * close window) into store/theme actions and hosts the xterm container.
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

  const containerRef = useXterm({
    windowId,
    username,
    focused,
    onEffect: handleEffect,
  })

  return (
    <div className="h-full min-h-0 bg-inset">
      <div
        ref={containerRef}
        data-terminal
        aria-label="Terminal"
        className="terminal-screen h-full w-full"
      />
    </div>
  )
}
