import * as React from "react"
import { CircleAlert, Info } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Toggle } from "@/components/ui/toggle"
import { NightLightPreview } from "@/features/settings/components/night-light-preview"
import { SettingSlider } from "@/features/settings/components/setting-slider"
import { SettingsSection } from "@/features/settings/components/settings-section"
import { useSolarSummary } from "@/features/settings/hooks/use-solar-summary"
import {
  LOCATION_PERMISSION_MESSAGE,
  requestCurrentLocation,
} from "@/lib/system/geolocation"
import {
  MAX_NIGHT_LIGHT_TEMPERATURE,
  MIN_NIGHT_LIGHT_TEMPERATURE,
  NIGHT_LIGHT_TEMPERATURE_STEP,
  isCustomScheduleValid,
  type NightLightSchedule,
} from "@/lib/system/night-light"
import { useSettingsStore } from "@/store/settings"

const SCHEDULE_OPTIONS: Array<{
  id: NightLightSchedule
  label: string
}> = [
  { id: "manual", label: "Manual" },
  { id: "sunset-to-sunrise", label: "Sunset to Sunrise" },
  { id: "custom", label: "Custom schedule" },
]

function formatKelvin(value: number) {
  return `${value} K`
}

/** Night Light toggle, tint controls, color temperature, and schedule. */
export function NightLightSettings() {
  const nightLight = useSettingsStore((state) => state.nightLight)
  const setNightLight = useSettingsStore((state) => state.setNightLight)
  const strength = useSettingsStore((state) => state.nightLightStrength)
  const setStrength = useSettingsStore((state) => state.setNightLightStrength)
  const temperature = useSettingsStore((state) => state.nightLightTemperature)
  const setTemperature = useSettingsStore(
    (state) => state.setNightLightTemperature
  )
  const schedule = useSettingsStore((state) => state.nightLightSchedule)
  const setSchedule = useSettingsStore((state) => state.setNightLightSchedule)
  const scheduleStart = useSettingsStore(
    (state) => state.nightLightScheduleStart
  )
  const setScheduleStart = useSettingsStore(
    (state) => state.setNightLightScheduleStart
  )
  const scheduleEnd = useSettingsStore((state) => state.nightLightScheduleEnd)
  const setScheduleEnd = useSettingsStore(
    (state) => state.setNightLightScheduleEnd
  )
  const location = useSettingsStore((state) => state.nightLightLocation)
  const setLocation = useSettingsStore((state) => state.setNightLightLocation)

  const [locating, setLocating] = React.useState(false)
  const [locationError, setLocationError] = React.useState<string | null>(null)
  const requestIdRef = React.useRef(0)
  const solarSummary = useSolarSummary(location)
  const customScheduleValid = isCustomScheduleValid(scheduleStart, scheduleEnd)

  React.useEffect(
    () => () => {
      requestIdRef.current += 1
    },
    []
  )

  const handleScheduleChange = (mode: NightLightSchedule) => {
    setLocationError(null)
    if (mode !== "sunset-to-sunrise" || location) {
      setSchedule(mode)
      return
    }

    const requestId = ++requestIdRef.current
    setLocating(true)
    void requestCurrentLocation()
      .then((nextLocation) => {
        if (requestId !== requestIdRef.current) return
        setLocation(nextLocation)
        setSchedule("sunset-to-sunrise")
      })
      .catch((error: unknown) => {
        if (requestId !== requestIdRef.current) return
        setLocationError(
          error instanceof Error ? error.message : LOCATION_PERMISSION_MESSAGE
        )
      })
      .finally(() => {
        if (requestId === requestIdRef.current) setLocating(false)
      })
  }

  return (
    <SettingsSection
      id="night-light"
      title="Night Light"
      description="Apply a warm tint to the desktop for evening viewing."
      action={
        <Switch
          checked={nightLight}
          onCheckedChange={setNightLight}
          aria-label="Night Light"
        />
      }
    >
      <SettingSlider
        label="Strength"
        value={strength}
        onChange={setStrength}
        description="Controls how strong the warm tint appears."
      />

      <SettingSlider
        label="Color temperature"
        value={temperature}
        min={MIN_NIGHT_LIGHT_TEMPERATURE}
        max={MAX_NIGHT_LIGHT_TEMPERATURE}
        step={NIGHT_LIGHT_TEMPERATURE_STEP}
        onChange={setTemperature}
        formatValue={formatKelvin}
        description="Lower values are warmer; 6500 K is neutral."
      />

      <NightLightPreview strength={strength} temperature={temperature} />

      <div className="flex flex-col gap-3 rounded-lg border border-border/60 bg-muted/20 p-3">
        <div className="flex flex-col gap-0.5">
          <h3 id="night-light-schedule-heading" className="text-xs font-medium">
            Schedule
          </h3>
          <p className="text-xs text-muted-foreground">
            Automatically turn Night Light on and off.
          </p>
        </div>
        <div
          role="group"
          aria-labelledby="night-light-schedule-heading"
          className="flex flex-wrap gap-1.5"
        >
          {SCHEDULE_OPTIONS.map((option) => (
            <Toggle
              key={option.id}
              variant="outline"
              size="sm"
              pressed={schedule === option.id}
              disabled={locating}
              onPressedChange={() => handleScheduleChange(option.id)}
              aria-label={option.label}
              className="aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
            >
              {option.label}
            </Toggle>
          ))}
        </div>

        {locating ? (
          <p role="status" className="text-xs text-muted-foreground">
            Requesting location…
          </p>
        ) : null}

        {locationError ? (
          <Alert variant="destructive">
            <CircleAlert aria-hidden="true" />
            <AlertTitle>Location unavailable</AlertTitle>
            <AlertDescription>{locationError}</AlertDescription>
          </Alert>
        ) : null}

        {schedule === "sunset-to-sunrise" && !location && !locationError ? (
          <Alert>
            <Info aria-hidden="true" />
            <AlertTitle>Location required</AlertTitle>
            <AlertDescription>{LOCATION_PERMISSION_MESSAGE}</AlertDescription>
          </Alert>
        ) : null}

        {schedule === "sunset-to-sunrise" && location && solarSummary ? (
          <p className="text-xs text-muted-foreground tabular-nums">
            {solarSummary}
          </p>
        ) : null}

        {schedule === "custom" ? (
          <div className="flex flex-col gap-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="night-light-schedule-start">Start</Label>
                <Input
                  id="night-light-schedule-start"
                  type="time"
                  value={scheduleStart}
                  onChange={(event) => setScheduleStart(event.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="night-light-schedule-end">End</Label>
                <Input
                  id="night-light-schedule-end"
                  type="time"
                  value={scheduleEnd}
                  onChange={(event) => setScheduleEnd(event.target.value)}
                />
              </div>
            </div>
            {customScheduleValid ? (
              <p className="text-xs text-muted-foreground">
                Times that pass midnight are supported.
              </p>
            ) : (
              <Alert variant="destructive">
                <CircleAlert aria-hidden="true" />
                <AlertTitle>Invalid schedule</AlertTitle>
                <AlertDescription>
                  Start and end times must be different.
                </AlertDescription>
              </Alert>
            )}
          </div>
        ) : null}
      </div>
    </SettingsSection>
  )
}
