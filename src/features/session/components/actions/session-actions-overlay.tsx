import * as React from "react"
import { Lock, LogOut, Power } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useClockNow, useShowSeconds, useTimeFormat } from "@/hooks/use-clock"
import { formatSessionTime } from "@/lib/common/date"
import { MACHINE, USER } from "@/lib/session/profile"
import { isEditableTarget } from "@/lib/common/dom"

type SessionActionsOverlayProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onLock: () => void
  onLogout: () => void
  onShutdown: () => void
}

type ConfirmAction = "logout" | "shutdown"

/**
 * Two-click confirmation state machine: the first request arms an action,
 * and repeating the same action confirms it while a different one replaces it.
 */
export function toggleConfirmation(
  current: ConfirmAction | null,
  action: ConfirmAction
): { pending: ConfirmAction | null; confirmed: boolean } {
  if (current === action) return { pending: null, confirmed: true }
  return { pending: action, confirmed: false }
}

/** Full-screen lock/logout/shutdown overlay; mounts its dialog only while open. */
export function SessionActionsOverlay({
  open,
  ...props
}: SessionActionsOverlayProps) {
  if (!open) return null
  return <SessionActionsDialog {...props} />
}

/** Overlay body with live clock, keyboard shortcuts, and two-step confirmation. */
function SessionActionsDialog({
  onOpenChange,
  onLock,
  onLogout,
  onShutdown,
}: Omit<SessionActionsOverlayProps, "open">) {
  const now = new Date(useClockNow())
  const timeFormat = useTimeFormat()
  const showSeconds = useShowSeconds()
  const [confirming, setConfirming] = React.useState<ConfirmAction | null>(null)

  const requestAction = React.useCallback(
    (action: ConfirmAction, perform: () => void) => {
      const result = toggleConfirmation(confirming, action)
      setConfirming(result.pending)
      if (result.confirmed) perform()
    },
    [confirming]
  )

  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) {
        return
      }

      if (isEditableTarget(event.target)) {
        return
      }

      const key = event.key.toLowerCase()

      if (key === "escape") {
        event.preventDefault()
        onOpenChange(false)
      } else if (key === "l") {
        event.preventDefault()
        onLock()
      } else if (key === "o") {
        event.preventDefault()
        requestAction("logout", onLogout)
      } else if (key === "s") {
        event.preventDefault()
        requestAction("shutdown", onShutdown)
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [onLock, onLogout, onOpenChange, onShutdown, requestAction])

  const handle = `${USER.username}@${MACHINE.hostname}`
  const confirmingLogout = confirming === "logout"
  const confirmingShutdown = confirming === "shutdown"

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Session actions"
      className="fixed inset-0 isolate z-[100] overflow-hidden bg-background/35 text-foreground backdrop-blur-2xl backdrop-saturate-150"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,color-mix(in_oklab,var(--color-foreground)_5%,transparent),transparent_65%)]"
      />
      <header className="absolute inset-x-0 top-8 flex flex-col items-center gap-2.5 px-6 sm:top-10">
        <h2 className="pl-[0.32em] text-lg font-medium tracking-[0.32em] text-foreground/90 uppercase">
          Session
        </h2>
        <Badge
          variant="outline"
          className="rounded-full border-foreground/10 bg-card/35 px-3 py-1 font-mono text-[10px] font-normal text-muted-foreground shadow-sm backdrop-blur-xl"
        >
          {handle} <span className="mx-1 text-foreground/30">·</span>{" "}
          {formatSessionTime(now, timeFormat, showSeconds)}
        </Badge>
      </header>

      <div className="relative flex h-full items-center justify-center px-6 py-24">
        <div className="grid w-full max-w-[620px] grid-cols-3 gap-5 sm:gap-8 lg:gap-12">
          <Button
            type="button"
            variant="sessionLock"
            size="session"
            aria-label="Lock"
            onClick={onLock}
          >
            <Lock className="size-12" strokeWidth={1.5} />
            <span className="flex flex-col items-center gap-1">
              <span className="text-base leading-none font-semibold tracking-[0.12em] text-foreground uppercase">
                Lock
              </span>
              <span className="text-[10px] leading-tight text-muted-foreground">
                Secure session
              </span>
            </span>
          </Button>
          <Button
            type="button"
            variant="sessionLogout"
            size="session"
            aria-label={confirmingLogout ? "Confirm logout" : "Logout"}
            onClick={() => requestAction("logout", onLogout)}
          >
            <LogOut className="size-12" strokeWidth={1.5} />
            <span className="flex flex-col items-center gap-1">
              <span className="text-base leading-none font-semibold tracking-[0.12em] text-foreground uppercase">
                {confirmingLogout ? "Logout?" : "Logout"}
              </span>
              <span className="text-[10px] leading-tight text-muted-foreground">
                {confirmingLogout
                  ? "Click again to log out"
                  : "End current session"}
              </span>
            </span>
          </Button>
          <Button
            type="button"
            variant="sessionShutdown"
            size="session"
            aria-label={confirmingShutdown ? "Confirm shutdown" : "Shutdown"}
            onClick={() => requestAction("shutdown", onShutdown)}
          >
            <Power className="size-12" strokeWidth={1.5} />
            <span className="flex flex-col items-center gap-1">
              <span className="text-base leading-none font-semibold tracking-[0.12em] text-foreground uppercase">
                {confirmingShutdown ? "Shutdown?" : "Shutdown"}
              </span>
              <span className="text-[10px] leading-tight text-muted-foreground">
                {confirmingShutdown
                  ? "Click again to shut down"
                  : "Power off system"}
              </span>
            </span>
          </Button>
        </div>
      </div>

      <footer className="absolute inset-x-0 bottom-7 px-6">
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-mono text-[10px] tracking-wide text-muted-foreground">
          <span>
            <kbd>[Esc]</kbd> Cancel
          </span>
          <span aria-hidden="true" className="text-foreground/25">
            ·
          </span>
          <span>
            <kbd>[L]</kbd> Lock
          </span>
          <span aria-hidden="true" className="text-foreground/25">
            ·
          </span>
          <span>
            <kbd>[O]</kbd> Logout
          </span>
          <span aria-hidden="true" className="text-foreground/25">
            ·
          </span>
          <span>
            <kbd>[S]</kbd> Shutdown
          </span>
        </div>
      </footer>
    </div>
  )
}
