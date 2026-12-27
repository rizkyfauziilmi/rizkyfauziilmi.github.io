import * as React from "react"

import type { ScheduleState } from "@/lib/system/schedule"
import { getClockNow, useClockStore } from "@/store/clock"

/** Latest schedule result plus a counter incremented on every evaluation. */
export type ScheduleSnapshot = {
  active: boolean | null
  evaluation: number
}

/**
 * Evaluates an automatic schedule against the shared OS clock and re-evaluates
 * on clock changes, visibility changes, and the schedule's next transition.
 * Returns `active: null` when disabled or when the schedule cannot resolve.
 */
export function useScheduleState(
  enabled: boolean,
  resolve: (now: Date) => ScheduleState | null
): ScheduleSnapshot {
  const clockMode = useClockStore((state) => state.clockMode)
  const manualOffsetMs = useClockStore((state) => state.manualOffsetMs)
  const [snapshot, setSnapshot] = React.useState<ScheduleSnapshot>(() => {
    if (!enabled) return { active: null, evaluation: 0 }
    const state = resolve(new Date(getClockNow()))
    return { active: state ? state.active : null, evaluation: 0 }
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
      setSnapshot((previous) => ({
        active: state ? state.active : null,
        evaluation: previous.evaluation + 1,
      }))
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

  return {
    active: enabled ? snapshot.active : null,
    evaluation: snapshot.evaluation,
  }
}
