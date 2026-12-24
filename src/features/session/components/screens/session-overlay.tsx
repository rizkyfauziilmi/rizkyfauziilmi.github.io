import { LockScreen } from "@/features/session/components/screens/lock-screen"
import { LogoutScreen } from "@/features/session/components/screens/logout-screen"
import { ShutdownScreen } from "@/features/session/components/screens/shutdown-screen"
import { getUser } from "@/lib/session/session"
import { useSessionStore } from "@/store/session"

/** Switches between the lock, logout, and shutdown screens based on session state. */
export function SessionOverlay() {
  const screen = useSessionStore((state) => state.screen)
  const activeUserId = useSessionStore((state) => state.activeUserId)

  if (screen === "desktop") return null
  if (screen === "shutdown") return <ShutdownScreen />
  if (screen === "logout") return <LogoutScreen />

  return <LockScreen key={activeUserId} user={getUser(activeUserId)} />
}
