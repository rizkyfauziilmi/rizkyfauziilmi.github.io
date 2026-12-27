import { CircleAlert } from "lucide-react"

import { TimeField } from "@/components/time-field"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Switch } from "@/components/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { NightLightPreview } from "@/features/settings/components/night-light-preview"
import { SettingSlider } from "@/features/settings/components/setting-slider"
import { SettingsSection } from "@/features/settings/components/settings-section"
import { SolarLocationStatus } from "@/features/settings/components/solar-location-status"
import { useSolarLocationRequest } from "@/features/settings/hooks/use-solar-location-request"
import { useTimeFormat } from "@/hooks/use-clock"
import {
  MAX_NIGHT_LIGHT_TEMPERATURE,
  MIN_NIGHT_LIGHT_TEMPERATURE,
  NIGHT_LIGHT_TEMPERATURE_STEP,
  type NightLightSchedule,
} from "@/lib/system/night-light"
import { isCustomScheduleValid } from "@/lib/system/schedule"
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
  const location = useSettingsStore((state) => state.solarLocation)
  const { locating, error, clearError, requestLocation } =
    useSolarLocationRequest()
  const timeFormat = useTimeFormat()
  const customScheduleValid = isCustomScheduleValid(scheduleStart, scheduleEnd)

  const handleScheduleChange = async (mode: NightLightSchedule) => {
    clearError()
    if (mode !== "sunset-to-sunrise" || location) {
      setSchedule(mode)
      return
    }

    const nextLocation = await requestLocation()
    if (nextLocation) setSchedule("sunset-to-sunrise")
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
        <ToggleGroup
          aria-labelledby="night-light-schedule-heading"
          value={[schedule]}
          onValueChange={(values) => {
            const next = values[0] as NightLightSchedule | undefined
            if (next && next !== schedule) void handleScheduleChange(next)
          }}
          disabled={locating}
          className="flex-wrap gap-1.5"
        >
          {SCHEDULE_OPTIONS.map((option) => (
            <ToggleGroupItem
              key={option.id}
              value={option.id}
              variant="outline"
              size="sm"
              aria-label={option.label}
              className="aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
            >
              {option.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>

        <SolarLocationStatus
          active={schedule === "sunset-to-sunrise"}
          locating={locating}
          error={error}
        />

        {schedule === "custom" ? (
          <div className="flex flex-col gap-2">
            <div className="grid grid-cols-2 gap-3">
              <TimeField
                id="night-light-schedule-start"
                label="Start"
                value={scheduleStart}
                timeFormat={timeFormat}
                onChange={setScheduleStart}
              />
              <TimeField
                id="night-light-schedule-end"
                label="End"
                value={scheduleEnd}
                timeFormat={timeFormat}
                onChange={setScheduleEnd}
              />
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
