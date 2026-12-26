import * as React from "react"

import type { NightLightLocation } from "@/lib/system/night-light"
import { formatSolarSummary, getSolarTimes } from "@/lib/system/solar"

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
  const [state, setState] = React.useState<SolarSummaryState | null>(null)

  React.useEffect(() => {
    if (!location) return undefined

    const update = () => {
      const times = getSolarTimes(
        new Date(),
        location.latitude,
        location.longitude
      )
      setState({
        location,
        summary: times ? formatSolarSummary(times) : UNAVAILABLE_SUMMARY,
      })
    }

    update()
    const interval = window.setInterval(update, SOLAR_SUMMARY_REFRESH_MS)
    return () => window.clearInterval(interval)
  }, [location])

  if (!location || state?.location !== location) return null
  return state.summary
}
