import * as React from "react"

import {
  autoLockTimeoutMs,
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
 * Locks the desktop after the configured idle duration without user activity.
 * Runs only on the desktop and pauses while caffeine mode is enabled; returning
 * from caffeine or changing the duration starts from the latest activity time.
 * Activity writes are throttled to once per second to avoid excessive storage
 * writes while the in-memory timestamp keeps duration changes accurate.
 */
export function useAutoLock() {
  const screen = useSessionStore((state) => state.screen)
  const caffeine = useSettingsStore((state) => state.caffeine)
  const autoLockMinutes = useSettingsStore((state) => state.autoLockMinutes)
  const wasCaffeineRef = React.useRef(caffeine)
  const rememberedActivityRef = React.useRef<number | null>(null)

  React.useEffect(() => {
    const resumedFromCaffeine = wasCaffeineRef.current
    wasCaffeineRef.current = caffeine
    if (screen !== "desktop" || caffeine) return undefined

    const timeout = autoLockTimeoutMs(autoLockMinutes)
    const now = Date.now()
    const stored = readLastActivity()
    const remembered = rememberedActivityRef.current
    const latest = Math.max(
      stored !== null && stored <= now ? stored : 0,
      remembered !== null && remembered <= now ? remembered : 0
    )
    let lastActivity = resolveAutoLockStart(
      latest > 0 ? latest : stored,
      now,
      resumedFromCaffeine
    )
    rememberedActivityRef.current = lastActivity
    if (lastActivity === now) writeLastActivity(now)
    let lastArm = now
    let timeoutId = 0

    const lock = () => useSessionStore.getState().lock()

    if (isAutoLockExpired(lastActivity, now, timeout)) {
      lock()
      return undefined
    }

    // Re-arm after each timeout so the remaining duration stays accurate.
    const arm = (delay: number) => {
      window.clearTimeout(timeoutId)
      timeoutId = window.setTimeout(() => {
        const current = Date.now()
        if (isAutoLockExpired(lastActivity, current, timeout)) {
          lock()
          return
        }
        arm(timeout - (current - lastActivity))
      }, delay)
    }

    const handleActivity = () => {
      const current = Date.now()
      lastActivity = current
      rememberedActivityRef.current = current
      if (current - lastArm >= 1000) {
        lastArm = current
        writeLastActivity(current)
        arm(timeout)
      }
    }

    // Background timers are throttled, so re-check idle time when the tab returns.
    const handleVisibilityChange = () => {
      if (document.visibilityState !== "visible") return
      const current = Date.now()
      if (isAutoLockExpired(lastActivity, current, timeout)) {
        lock()
        return
      }
      arm(timeout - (current - lastActivity))
    }

    arm(timeout - (now - lastActivity))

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
  }, [screen, caffeine, autoLockMinutes])
}
