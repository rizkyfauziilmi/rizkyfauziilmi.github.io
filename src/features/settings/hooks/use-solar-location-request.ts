import * as React from "react"

import {
  LOCATION_PERMISSION_MESSAGE,
  requestCurrentLocation,
} from "@/lib/system/geolocation"
import type { SolarCoordinates } from "@/lib/system/solar"
import { useSettingsStore } from "@/store/settings"

export type SolarLocationRequest = {
  locating: boolean
  error: string | null
  cancel: () => void
  requestLocation: () => Promise<SolarCoordinates | null>
}

/**
 * Ensures the shared solar coordinates are available, requesting browser
 * geolocation once when missing and ignoring stale results after cancellation
 * or unmount.
 */
export function useSolarLocationRequest(): SolarLocationRequest {
  const location = useSettingsStore((state) => state.solarLocation)
  const setLocation = useSettingsStore((state) => state.setSolarLocation)
  const [locating, setLocating] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const requestIdRef = React.useRef(0)

  React.useEffect(
    () => () => {
      requestIdRef.current += 1
    },
    []
  )

  const cancel = React.useCallback(() => {
    requestIdRef.current += 1
    setLocating(false)
    setError(null)
  }, [])

  const requestLocation = React.useCallback(async () => {
    setError(null)
    if (location) return location

    const requestId = ++requestIdRef.current
    setLocating(true)
    try {
      const nextLocation = await requestCurrentLocation()
      if (requestId !== requestIdRef.current) return null
      setLocation(nextLocation)
      return nextLocation
    } catch (requestError: unknown) {
      if (requestId !== requestIdRef.current) return null
      setError(
        requestError instanceof Error
          ? requestError.message
          : LOCATION_PERMISSION_MESSAGE
      )
      return null
    } finally {
      if (requestId === requestIdRef.current) setLocating(false)
    }
  }, [location, setLocation])

  return { locating, error, cancel, requestLocation }
}
