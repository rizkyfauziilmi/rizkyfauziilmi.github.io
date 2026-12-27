import * as React from "react"

import { DateTimePicker } from "@/components/date-time-picker"
import {
  TimeFormatPicker,
  TimeSourcePicker,
} from "@/components/clock-preferences"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useClockNow, useTimeFormat } from "@/hooks/use-clock"
import { formatClockTime, formatTriggerLabel } from "@/lib/common/date"
import {
  createLocalDateTimeFromDay,
  type ClockMode,
} from "@/lib/system/os-clock"
import { getClockNow, useClockStore } from "@/store/clock"
import { SettingsSection } from "@/features/settings/components/settings-section"

function TimeFormatSettings() {
  const timeFormat = useTimeFormat()
  const setTimeFormat = useClockStore((state) => state.setTimeFormat)
  const now = new Date(useClockNow())

  return (
    <SettingsSection
      id="time-format"
      title="Time format"
      description="Choose how clock times appear across the desktop."
    >
      <TimeFormatPicker value={timeFormat} onChange={setTimeFormat} />
      <p
        aria-live="polite"
        className="text-xs text-muted-foreground tabular-nums"
      >
        Preview:{" "}
        <span className="font-medium text-foreground">
          {formatTriggerLabel(now, timeFormat)}
        </span>{" "}
        · {formatClockTime(now, timeFormat, { seconds: true })}
      </p>
    </SettingsSection>
  )
}

function currentManualDraft() {
  const now = new Date(getClockNow())
  return {
    date: now,
    time: formatClockTime(now, "24h"),
  }
}

function DateTimeSourceSettings() {
  const clockMode = useClockStore((state) => state.clockMode)
  const setAutomaticTime = useClockStore((state) => state.setAutomaticTime)
  const saveManualTime = useClockStore((state) => state.setManualTime)
  const timeFormat = useTimeFormat()
  const [initialManual] = React.useState(currentManualDraft)
  const [manualEditorOpen, setManualEditorOpen] = React.useState(
    clockMode === "manual"
  )
  const [manualDate, setManualDate] = React.useState(initialManual.date)
  const [manualTime, setManualTime] = React.useState(initialManual.time)
  const [error, setError] = React.useState<string | null>(null)

  const editorVisible = clockMode === "manual" || manualEditorOpen
  const selectedMode: ClockMode = editorVisible ? "manual" : "automatic"

  const handleModeChange = (nextMode: ClockMode) => {
    setError(null)
    if (nextMode === "manual") {
      if (clockMode !== "manual" && !manualEditorOpen) {
        const draft = currentManualDraft()
        setManualDate(draft.date)
        setManualTime(draft.time)
      }
      setManualEditorOpen(true)
      return
    }
    setManualEditorOpen(false)
    setAutomaticTime()
  }

  const selectedManualTime = createLocalDateTimeFromDay(manualDate, manualTime)

  const applyManualTime = () => {
    const target = selectedManualTime
    if (!target) {
      setError("Enter a valid date and time.")
      return
    }
    if (!saveManualTime(target)) {
      setError("Could not apply this date and time.")
      return
    }
    setError(null)
  }

  return (
    <SettingsSection
      id="date-time-source"
      title="Date & time"
      description="Follow browser time automatically or keep a manual clock offset."
    >
      <TimeSourcePicker value={selectedMode} onChange={handleModeChange} />
      <p className="text-xs text-muted-foreground">
        {selectedMode === "automatic"
          ? "Uses this browser's local time and time zone."
          : "Manual time keeps running from the applied date. Uses this browser's local time zone."}
      </p>

      {editorVisible ? (
        <>
          <DateTimePicker
            id="settings-manual-date-time"
            date={manualDate}
            time={manualTime}
            timeFormat={timeFormat}
            onDateChange={(date) => {
              setManualDate(date)
              setError(null)
            }}
            onTimeChange={(time) => {
              setManualTime(time)
              setError(null)
            }}
            error={error ?? undefined}
          />
          <p
            aria-live="polite"
            className="text-xs text-muted-foreground tabular-nums"
          >
            Selected:{" "}
            <span className="font-medium text-foreground">
              {selectedManualTime
                ? formatTriggerLabel(selectedManualTime, timeFormat)
                : "Invalid date or time"}
            </span>
          </p>
          {error ? (
            <Alert variant="destructive">
              <AlertTitle>Invalid date or time</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" onClick={applyManualTime}>
              Apply
            </Button>
            {clockMode === "manual" ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => handleModeChange("automatic")}
              >
                Use automatic time
              </Button>
            ) : null}
          </div>
        </>
      ) : null}
    </SettingsSection>
  )
}

/** Settings page for global time format and automatic or manual OS time. */
export function DateTimePage() {
  return (
    <ScrollArea className="h-full">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 p-5 @xl/settings:p-6 @3xl/settings:p-8">
        <header className="flex flex-col gap-1">
          <h1 className="cn-font-heading text-lg font-semibold">Date & Time</h1>
          <p className="text-sm text-muted-foreground">
            Set the clock format and choose where the desktop gets its time.
          </p>
        </header>

        <div className="flex flex-col gap-4">
          <TimeFormatSettings />
          <DateTimeSourceSettings />
        </div>
      </div>
    </ScrollArea>
  )
}
