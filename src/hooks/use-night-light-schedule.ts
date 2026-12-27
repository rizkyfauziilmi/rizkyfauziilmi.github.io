import * as React from "react"

import { useScheduleState } from "@/hooks/use-schedule-state"
import { getNightLightScheduleState } from "@/lib/system/night-light"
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
  const location = useSettingsStore((state) => state.solarLocation)
  const resolveSchedule = React.useCallback(
    (now: Date) =>
      getNightLightScheduleState(now, schedule, start, end, location),
    [schedule, start, end, location]
  )
  const { active, evaluation } = useScheduleState(
    schedule !== "manual",
    resolveSchedule
  )

  React.useEffect(() => {
    if (active === null) return
    const store = useSettingsStore.getState()
    if (store.nightLight !== active) {
      store.setNightLight(active)
    }
  }, [active, evaluation])
}
