import * as React from "react"

import { useShowSeconds, useTimeFormat } from "@/hooks/use-clock"
import type { NightLightLocation } from "@/lib/system/night-light"
import { formatSolarSummary, getSolarTimes } from "@/lib/system/solar"
import { getClockNow, useClockStore } from "@/store/clock"

const SOLAR_SUMMARY_REFRESH_MS = 60_000
const UNAVAILABLE_SUMMARY =
  "Sunrise and sunset are unavailable today at this location."

type SolarSummaryState = {
  location: NightLightLocation
  summary: string
}

/**
 * Resolves today's local sunrise/sunset summary for the given coordinates,
 * refreshing once a minute so it rolls over at midnight while mounted.
 */
export function useSolarSummary(location: NightLightLocation | null) {
  const timeFormat = useTimeFormat()
  const showSeconds = useShowSeconds()
  const clockMode = useClockStore((state) => state.clockMode)
  const manualOffsetMs = useClockStore((state) => state.manualOffsetMs)
  const [state, setState] = React.useState<SolarSummaryState | null>(null)

  React.useEffect(() => {
    if (!location) return undefined

    const update = () => {
      const times = getSolarTimes(
        new Date(getClockNow()),
        location.latitude,
        location.longitude
      )
      setState({
        location,
        summary: times
          ? formatSolarSummary(times, timeFormat, showSeconds)
          : UNAVAILABLE_SUMMARY,
      })
    }

    update()
    const interval = window.setInterval(update, SOLAR_SUMMARY_REFRESH_MS)
    return () => window.clearInterval(interval)
  }, [location, timeFormat, showSeconds, clockMode, manualOffsetMs])

  if (!location || state?.location !== location) return null
  return state.summary
}
