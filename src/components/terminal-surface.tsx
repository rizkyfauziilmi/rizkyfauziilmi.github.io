import "@xterm/xterm/css/xterm.css"

import { useXterm } from "@/hooks/use-xterm"
import type { TerminalEffect } from "@/lib/terminal/terminal-shell"

type TerminalSurfaceProps = {
  /** Session key used by the terminal store; host windows use their window id. */
  sessionId: string
  username: string
  focused: boolean
  onEffect: (effect: TerminalEffect) => void
  ariaLabel?: string
}

/**
 * Shared xterm surface for standalone terminal windows and the Code panel.
 * Hosts the mount point, persists/replays its session, and follows theme changes.
 */
export function TerminalSurface({
  sessionId,
  username,
  focused,
  onEffect,
  ariaLabel = "Terminal",
}: TerminalSurfaceProps) {
  const containerRef = useXterm({
    windowId: sessionId,
    username,
    focused,
    onEffect,
  })

  return (
    <div className="h-full min-h-0 bg-inset">
      <div
        ref={containerRef}
        data-terminal
        aria-label={ariaLabel}
        className="terminal-screen h-full w-full"
      />
    </div>
  )
}
