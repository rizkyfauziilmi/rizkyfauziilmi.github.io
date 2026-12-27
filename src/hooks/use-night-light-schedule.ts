import * as React from "react"

import { getNightLightScheduleState } from "@/lib/system/night-light"
import { getClockNow, useClockStore } from "@/store/clock"
import { useSettingsStore } from "@/store/settings"

/**
 * Applies Night Light's automatic schedule while mounted. Evaluates on mount
 * and on schedule changes, then arms a timer for the next transition and
 * re-evaluates when the tab becomes visible again.
 */
export function useNightLightSchedule() {
  const schedule = useSettingsStore((state) => state.nightLightSchedule)
  const start = useSettingsStore((state) => state.nightLightScheduleStart)
  const end = useSettingsStore((state) => state.nightLightScheduleEnd)
  const location = useSettingsStore((state) => state.nightLightLocation)
  const clockMode = useClockStore((state) => state.clockMode)
  const manualOffsetMs = useClockStore((state) => state.manualOffsetMs)

  React.useEffect(() => {
    if (schedule === "manual") return undefined

    let timeoutId: number | null = null

    const clearTimer = () => {
      if (timeoutId === null) return
      window.clearTimeout(timeoutId)
      timeoutId = null
    }

    const evaluate = () => {
      clearTimer()
      const now = new Date(getClockNow())
      const state = getNightLightScheduleState(
        now,
        schedule,
        start,
        end,
        location
      )
      if (!state) return

      const store = useSettingsStore.getState()
      if (store.nightLight !== state.active) {
        store.setNightLight(state.active)
      }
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
  }, [schedule, start, end, location, clockMode, manualOffsetMs])
}
