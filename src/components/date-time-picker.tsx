import { CalendarDays } from "lucide-react"

import { TimeField } from "@/components/time-field"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Label } from "@/components/ui/label"
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import { formatSelectedDate } from "@/lib/common/date"
import { DEFAULT_DATE_FORMAT } from "@/lib/system/date-format"
import type { TimeFormat } from "@/lib/system/os-clock"
import { useSettingsStore } from "@/store/settings"

type DateTimePickerProps = {
  id: string
  /** Selected local calendar day. */
  date: Date
  /** Canonical 24-hour `HH:mm` time. */
  time: string
  timeFormat: TimeFormat
  dateFormat?: string
  onDateChange: (date: Date) => void
  onTimeChange: (time: string) => void
  disabled?: boolean
  error?: string
}

/**
 * Shared date and time editor for manual OS clock settings and onboarding.
 * The calendar edits the local day while TimeField emits canonical 24h time.
 */
export function DateTimePicker({
  id,
  date,
  time,
  timeFormat,
  dateFormat = DEFAULT_DATE_FORMAT,
  onDateChange,
  onTimeChange,
  disabled = false,
  error,
}: DateTimePickerProps) {
  const weekStartsOn = useSettingsStore((state) => state.weekStartsOn)
  const errorId = error ? `${id}-error` : undefined

  return (
    <div className="grid gap-3 @md:grid-cols-2">
      <div className="flex flex-col gap-1.5">
        <Label id={`${id}-date-label`} htmlFor={`${id}-date`}>
          Date
        </Label>
        <Popover>
          <PopoverTrigger
            render={
              <Button
                id={`${id}-date`}
                type="button"
                variant="outline"
                disabled={disabled}
                aria-invalid={error ? true : undefined}
                aria-describedby={errorId}
                className="w-full justify-start gap-2 font-normal"
              />
            }
          >
            <CalendarDays aria-hidden="true" />
            <span className="truncate">
              {formatSelectedDate(date, dateFormat)}
            </span>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-auto p-0">
            <PopoverTitle className="sr-only">Choose date</PopoverTitle>
            <Calendar
              mode="single"
              selected={date}
              weekStartsOn={weekStartsOn}
              onSelect={(nextDate) => {
                if (nextDate) onDateChange(nextDate)
              }}
              defaultMonth={date}
              autoFocus
            />
          </PopoverContent>
        </Popover>
      </div>

      <TimeField
        id={`${id}-time`}
        label="Time"
        value={time}
        timeFormat={timeFormat}
        disabled={disabled}
        invalid={Boolean(error)}
        onChange={onTimeChange}
        aria-describedby={errorId}
      />
    </div>
  )
}
