import * as React from "react"

import {
  AUTO_LOCK_MS,
  isAutoLockExpired,
  readLastActivity,
  resolveAutoLockStart,
  writeLastActivity,
} from "@/lib/session/session"
import { useSessionStore } from "@/store/session"
import { useSettingsStore } from "@/store/settings"

const ACTIVITY_EVENTS = [
  "pointerdown",
  "pointermove",
  "keydown",
  "wheel",
  "touchstart",
] as const

/**
 * Locks the desktop after `AUTO_LOCK_MS` without user activity.
 * Runs only on the desktop and pauses while caffeine mode is enabled; returning
 * from caffeine starts a fresh idle window. Activity writes are throttled to
 * once per second to avoid excessive localStorage writes.
 */
export function useAutoLock() {
  const screen = useSessionStore((state) => state.screen)
  const caffeine = useSettingsStore((state) => state.caffeine)
  const wasCaffeineRef = React.useRef(caffeine)

  React.useEffect(() => {
    const resumedFromCaffeine = wasCaffeineRef.current
    wasCaffeineRef.current = caffeine
    if (screen !== "desktop" || caffeine) return undefined

    const now = Date.now()
    let lastActivity = resolveAutoLockStart(
      readLastActivity(),
      now,
      resumedFromCaffeine
    )
    if (lastActivity === now) writeLastActivity(now)
    let lastArm = now
    let timeoutId = 0

    const lock = () => useSessionStore.getState().lock()

    if (isAutoLockExpired(lastActivity, now)) {
      lock()
      return undefined
    }

    // Re-arm after each timeout so the remaining duration stays accurate.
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
        writeLastActivity(now)
        arm(AUTO_LOCK_MS)
      }
    }

    // Background timers are throttled, so re-check idle time when the tab returns.
    const handleVisibilityChange = () => {
      if (document.visibilityState !== "visible") return
      const now = Date.now()
      if (isAutoLockExpired(lastActivity, now)) {
        lock()
        return
      }
      arm(AUTO_LOCK_MS - (now - lastActivity))
    }

    arm(AUTO_LOCK_MS - (now - lastActivity))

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
  }, [screen, caffeine])
}
