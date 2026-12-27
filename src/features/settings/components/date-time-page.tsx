import * as React from "react"

import { DateTimePicker } from "@/components/date-time-picker"
import { DateFormatPicker } from "@/components/date-format-picker"
import {
  ShowSecondsSwitch,
  TimeFormatPicker,
  TimeSourcePicker,
} from "@/components/clock-preferences"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  useClockNow,
  useDateFormat,
  useShowSeconds,
  useTimeFormat,
} from "@/hooks/use-clock"
import {
  formatClockTime,
  formatDate,
  formatTriggerLabel,
} from "@/lib/common/date"
import { validateDateFormat } from "@/lib/system/date-format"
import {
  createLocalDateTimeFromDay,
  type ClockMode,
} from "@/lib/system/os-clock"
import { getClockNow, useClockStore } from "@/store/clock"
import { SettingsSection } from "@/features/settings/components/settings-section"

function TimeFormatSettings() {
  const timeFormat = useTimeFormat()
  const showSeconds = useShowSeconds()
  const dateFormat = useDateFormat()
  const setTimeFormat = useClockStore((state) => state.setTimeFormat)
  const setShowSeconds = useClockStore((state) => state.setShowSeconds)
  const now = new Date(useClockNow())

  return (
    <SettingsSection
      id="time-format"
      title="Time format"
      description="Choose how clock times appear across the desktop."
    >
      <TimeFormatPicker value={timeFormat} onChange={setTimeFormat} />
      <ShowSecondsSwitch
        id="settings-show-seconds"
        checked={showSeconds}
        onCheckedChange={setShowSeconds}
      />
      <p
        aria-live="polite"
        className="text-xs text-muted-foreground tabular-nums"
      >
        Preview:{" "}
        <span className="font-medium text-foreground">
          {formatTriggerLabel(now, timeFormat, dateFormat, showSeconds)}
        </span>
      </p>
    </SettingsSection>
  )
}

function DateFormatSettings() {
  const dateFormat = useDateFormat()
  const setDateFormat = useClockStore((state) => state.setDateFormat)
  const [draft, setDraft] = React.useState(dateFormat)
  const now = new Date(useClockNow())
  const validation = validateDateFormat(draft)
  const activePattern = validation.valid ? validation.pattern : dateFormat

  return (
    <SettingsSection
      id="date-format"
      title="Date format"
      description="Pick a preset or enter a custom date-fns pattern for calendar dates."
    >
      <DateFormatPicker
        id="settings-date-format"
        value={draft}
        onChange={(next) => {
          setDraft(next)
          if (validateDateFormat(next).valid) {
            setDateFormat(next)
          }
        }}
      />
      <p
        aria-live="polite"
        className="text-xs text-muted-foreground tabular-nums"
      >
        Date preview:{" "}
        <span className="font-medium text-foreground">
          {formatDate(now, activePattern)}
        </span>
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
  const dateFormat = useDateFormat()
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
            dateFormat={dateFormat}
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
                ? formatTriggerLabel(selectedManualTime, timeFormat, dateFormat)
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

/** Settings page for global time/date formats and automatic or manual OS time. */
export function DateTimePage() {
  return (
    <ScrollArea className="h-full">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 p-5 @xl/settings:p-6 @3xl/settings:p-8">
        <header className="flex flex-col gap-1">
          <h1 className="cn-font-heading text-lg font-semibold">Date & Time</h1>
          <p className="text-sm text-muted-foreground">
            Set the time and date formats and choose where the desktop gets its
            time.
          </p>
        </header>

        <div className="flex flex-col gap-4">
          <TimeFormatSettings />
          <DateFormatSettings />
          <DateTimeSourceSettings />
        </div>
      </div>
    </ScrollArea>
  )
}
