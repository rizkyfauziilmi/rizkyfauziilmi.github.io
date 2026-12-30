import * as React from "react"

import { useTheme } from "@/hooks/use-theme"
import { getUser } from "@/lib/session/session"
import type { TerminalEffect } from "@/lib/terminal/terminal-shell"
import { useSessionStore } from "@/store/session"
import { useWindowStore } from "@/store/windows"

/**
 * Shared terminal effect wiring: resolves the active session username and
 * translates shell effects into app, theme, and window actions. The host
 * supplies how `closeWindow` should behave (close window or terminal pane).
 */
export function useTerminalHost(onCloseWindow: () => void) {
  const { setTheme } = useTheme()
  const activeUserId = useSessionStore((state) => state.activeUserId)
  const username = getUser(activeUserId).username
  const onCloseWindowRef = React.useRef(onCloseWindow)

  React.useEffect(() => {
    onCloseWindowRef.current = onCloseWindow
  })

  const onEffect = React.useCallback(
    (effect: TerminalEffect) => {
      switch (effect.type) {
        case "openApp":
          useWindowStore.getState().openWindow(effect.appId)
          break
        case "openFile":
          useWindowStore.getState().openFileWindow(effect.path)
          break
        case "setTheme":
          setTheme(effect.theme)
          break
        case "closeWindow":
          onCloseWindowRef.current()
          break
      }
    },
    [setTheme]
  )

  return { username, onEffect }
}
