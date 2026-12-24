import { TerminalSurface } from "@/components/terminal-surface"
import { useTerminalHost } from "@/hooks/use-terminal-host"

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
  const { username, onEffect } = useTerminalHost(onClose)

  return (
    <TerminalSurface
      sessionId={sessionId}
      username={username}
      focused={focused}
      onEffect={onEffect}
      ariaLabel={label}
    />
  )
}
