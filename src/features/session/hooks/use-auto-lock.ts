import * as React from "react"

import { AUTO_LOCK_MS, isAutoLockExpired } from "@/lib/session"
import { useSessionStore } from "@/store/session"

const ACTIVITY_EVENTS = [
  "pointerdown",
  "pointermove",
  "keydown",
  "wheel",
  "touchstart",
] as const

export function useAutoLock() {
  const screen = useSessionStore((state) => state.screen)

  React.useEffect(() => {
    if (screen !== "desktop") return undefined

    let lastActivity = Date.now()
    let lastArm = lastActivity
    let timeoutId = 0

    const lock = () => useSessionStore.getState().lock()

    const arm = (delay: number) => {
      window.clearTimeout(timeoutId)
      timeoutId = window.setTimeout(() => {
        const now = Date.now()
        if (isAutoLockExpired(lastActivity, now)) {
          lock()
          return
        }
        arm(AUTO_LOCK_MS - (now - lastActivity))
      }, delay)
    }

    const handleActivity = () => {
      const now = Date.now()
      lastActivity = now
      if (now - lastArm >= 1000) {
        lastArm = now
        arm(AUTO_LOCK_MS)
      }
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState !== "visible") return
      const now = Date.now()
      if (isAutoLockExpired(lastActivity, now)) {
        lock()
        return
      }
      arm(AUTO_LOCK_MS - (now - lastActivity))
    }

    arm(AUTO_LOCK_MS)

    for (const event of ACTIVITY_EVENTS) {
      window.addEventListener(event, handleActivity, {
        capture: true,
        passive: true,
      })
    }
    document.addEventListener("visibilitychange", handleVisibilityChange)

    return () => {
      window.clearTimeout(timeoutId)
      for (const event of ACTIVITY_EVENTS) {
        window.removeEventListener(event, handleActivity, true)
      }
      document.removeEventListener("visibilitychange", handleVisibilityChange)
    }
  }, [screen])
}
