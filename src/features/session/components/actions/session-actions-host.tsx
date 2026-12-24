import { SessionActionsOverlay } from "@/features/session/components/actions/session-actions-overlay"
import { useSessionStore } from "@/store/session"

/** Connects the global session actions overlay to the session store. */
export function SessionActionsHost() {
  const open = useSessionStore((state) => state.sessionActionsOpen)
  const close = useSessionStore((state) => state.closeSessionActions)
  const lock = useSessionStore((state) => state.lock)
  const logout = useSessionStore((state) => state.logout)
  const shutdown = useSessionStore((state) => state.shutdown)

  return (
    <SessionActionsOverlay
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) close()
      }}
      onLock={lock}
      onLogout={logout}
      onShutdown={shutdown}
    />
  )
}
