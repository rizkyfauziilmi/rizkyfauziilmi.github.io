import * as React from "react"

import type { ScheduleState } from "@/lib/system/schedule"
import { getClockNow, useClockStore } from "@/store/clock"

/**
 * Evaluates an automatic schedule against the shared OS clock and re-evaluates
 * on clock changes, visibility changes, and the schedule's next transition.
 * Returns `null` when disabled or when the schedule cannot resolve.
 */
export function useScheduleState(
  enabled: boolean,
  resolve: (now: Date) => ScheduleState | null
): boolean | null {
  const clockMode = useClockStore((state) => state.clockMode)
  const manualOffsetMs = useClockStore((state) => state.manualOffsetMs)
  const [active, setActive] = React.useState<boolean | null>(() => {
    if (!enabled) return null
    const state = resolve(new Date(getClockNow()))
    return state ? state.active : null
  })

  React.useEffect(() => {
    if (!enabled) return undefined

    let timeoutId: number | null = null

    const clearTimer = () => {
      if (timeoutId === null) return
      window.clearTimeout(timeoutId)
      timeoutId = null
    }

    const evaluate = () => {
      clearTimer()
      const now = new Date(getClockNow())
      const state = resolve(now)
      const nextActive = state ? state.active : null
      setActive((previous) => (previous === nextActive ? previous : nextActive))
      if (!state) return
      const delay = Math.max(0, state.nextTransition.getTime() - now.getTime())
      timeoutId = window.setTimeout(evaluate, delay)
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") evaluate()
    }

    evaluate()
    document.addEventListener("visibilitychange", handleVisibilityChange)

    return () => {
      clearTimer()
      document.removeEventListener("visibilitychange", handleVisibilityChange)
    }
  }, [enabled, resolve, clockMode, manualOffsetMs])

  return enabled ? active : null
}
