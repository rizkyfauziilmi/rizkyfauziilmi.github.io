import { CircleAlert, Info } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { useSolarSummary } from "@/features/settings/hooks/use-solar-summary"
import { LOCATION_PERMISSION_MESSAGE } from "@/lib/system/geolocation"
import { useSettingsStore } from "@/store/settings"

type SolarLocationStatusProps = {
  active: boolean
  locating: boolean
  error: string | null
}

/** Shared location-request feedback and daily solar summary for Settings. */
export function SolarLocationStatus({
  active,
  locating,
  error,
}: SolarLocationStatusProps) {
  const location = useSettingsStore((state) => state.solarLocation)
  const solarSummary = useSolarSummary(location)

  return (
    <>
      {locating ? (
        <p role="status" className="text-xs text-muted-foreground">
          Requesting location…
        </p>
      ) : null}

      {error ? (
        <Alert variant="destructive">
          <CircleAlert aria-hidden="true" />
          <AlertTitle>Location unavailable</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {active && !location && !error ? (
        <Alert>
          <Info aria-hidden="true" />
          <AlertTitle>Location required</AlertTitle>
          <AlertDescription>{LOCATION_PERMISSION_MESSAGE}</AlertDescription>
        </Alert>
      ) : null}

      {active && location && solarSummary ? (
        <p className="text-xs text-muted-foreground tabular-nums">
          {solarSummary}
        </p>
      ) : null}
    </>
  )
}
