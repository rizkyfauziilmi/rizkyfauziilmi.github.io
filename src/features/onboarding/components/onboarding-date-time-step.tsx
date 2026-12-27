import * as React from "react"
import { CircleAlert } from "lucide-react"

import {
  ShowSecondsSwitch,
  TimeFormatPicker,
  TimeSourcePicker,
} from "@/components/clock-preferences"
import { DateFormatPicker } from "@/components/date-format-picker"
import { DateTimePicker } from "@/components/date-time-picker"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { useRealNow } from "@/hooks/use-clock"
import { formatTriggerLabel } from "@/lib/common/date"
import {
  DEFAULT_DATE_FORMAT,
  validateDateFormat,
} from "@/lib/system/date-format"
import {
  createLocalDateTimeFromDay,
  type ClockMode,
  type TimeFormat,
} from "@/lib/system/os-clock"

type OnboardingDateTimeStepProps = {
  timeFormat: TimeFormat
  showSeconds: boolean
  dateFormat: string
  source: ClockMode
  date: Date
  time: string
  onTimeFormatChange: (format: TimeFormat) => void
  onShowSecondsChange: (showSeconds: boolean) => void
  onDateFormatChange: (format: string) => void
  onSourceChange: (source: ClockMode) => void
  onDateChange: (date: Date) => void
  onTimeChange: (time: string) => void
  onBack: () => void
  /** Applies the draft atomically; returns false if it could not be applied. */
  onNext: (manualTarget: Date | null) => boolean
}

/** Onboarding step for choosing clock formats and automatic or manual time. */
export function OnboardingDateTimeStep({
  timeFormat,
  showSeconds,
  dateFormat,
  source,
  date,
  time,
  onTimeFormatChange,
  onShowSecondsChange,
  onDateFormatChange,
  onSourceChange,
  onDateChange,
  onTimeChange,
  onBack,
  onNext,
}: OnboardingDateTimeStepProps) {
  const realNow = useRealNow()
  const [error, setError] = React.useState<string | null>(null)
  const dateFormatValidation = validateDateFormat(dateFormat)
  const effectiveDateFormat = dateFormatValidation.valid
    ? dateFormatValidation.pattern
    : DEFAULT_DATE_FORMAT
  const manualTarget = createLocalDateTimeFromDay(date, time)
  const previewDate = source === "automatic" ? new Date(realNow) : manualTarget

  const handleNext = () => {
    if (!dateFormatValidation.valid) {
      setError("Choose a valid date format.")
      return
    }
    let target: Date | null = null
    if (source === "manual") {
      if (!manualTarget) {
        setError("Choose a valid date and time.")
        return
      }
      target = manualTarget
    }
    if (!onNext(target)) {
      setError("Could not apply these date and time settings.")
      return
    }
    setError(null)
  }

  const previewLabel = !dateFormatValidation.valid
    ? "Invalid date format"
    : previewDate
      ? formatTriggerLabel(
          previewDate,
          timeFormat,
          effectiveDateFormat,
          showSeconds
        )
      : "Invalid date or time"

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <p className="text-xs font-medium text-muted-foreground">Time format</p>
        <TimeFormatPicker
          value={timeFormat}
          onChange={(format) => {
            setError(null)
            onTimeFormatChange(format)
          }}
        />
        <ShowSecondsSwitch
          id="onboarding-show-seconds"
          checked={showSeconds}
          onCheckedChange={(checked) => {
            setError(null)
            onShowSecondsChange(checked)
          }}
        />
      </div>

      <DateFormatPicker
        id="onboarding-date-format"
        value={dateFormat}
        onChange={(format) => {
          setError(null)
          onDateFormatChange(format)
        }}
      />

      <div className="flex flex-col gap-2">
        <p className="text-xs font-medium text-muted-foreground">Time source</p>
        <TimeSourcePicker
          value={source}
          onChange={(nextSource) => {
            setError(null)
            onSourceChange(nextSource)
          }}
        />
        <p className="text-xs text-muted-foreground">
          {source === "automatic"
            ? "Uses this browser's local time and time zone."
            : "Manual time keeps running after setup and uses this browser's local time zone."}
        </p>
      </div>

      {source === "manual" ? (
        <DateTimePicker
          id="onboarding-manual-date-time"
          date={date}
          time={time}
          timeFormat={timeFormat}
          dateFormat={effectiveDateFormat}
          onDateChange={(nextDate) => {
            setError(null)
            onDateChange(nextDate)
          }}
          onTimeChange={(nextTime) => {
            setError(null)
            onTimeChange(nextTime)
          }}
          error={error ?? undefined}
        />
      ) : null}

      <p
        aria-live="polite"
        className="rounded-lg bg-muted/60 px-3 py-2 text-xs text-muted-foreground"
      >
        {source === "automatic" ? "Current time: " : "Selected time: "}
        <span className="font-medium text-foreground tabular-nums">
          {previewLabel}
        </span>
      </p>

      {error ? (
        <Alert variant="destructive">
          <CircleAlert aria-hidden="true" />
          <AlertTitle>Invalid date or time</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex items-center justify-between gap-2">
        <Button type="button" variant="outline" onClick={onBack}>
          Back
        </Button>
        <Button type="button" onClick={handleNext}>
          Next
        </Button>
      </div>
    </div>
  )
}
