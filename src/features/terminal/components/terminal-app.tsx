import { TerminalSurface } from "@/components/terminal-surface"
import { useTerminalHost } from "@/hooks/use-terminal-host"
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
  const { username, onEffect } = useTerminalHost(() => {
    useWindowStore.getState().closeWindow(windowId)
  })

  return (
    <TerminalSurface
      sessionId={windowId}
      username={username}
      focused={focused}
      onEffect={onEffect}
    />
  )
}
