import { Label } from "@/components/ui/label"
import {
  TimePicker,
  TimePickerColumns,
  TimePickerConfirm,
  TimePickerContent,
  TimePickerFooter,
  TimePickerNow,
  TimePickerTrigger,
} from "@/components/ui/time-picker"
import { parseTimeValue, type TimeFormat } from "@/lib/system/os-clock"
import { cn } from "@/lib/utils"

type TimeFieldProps = {
  id: string
  label: string
  /** Canonical 24-hour `HH:mm` value. */
  value: string
  timeFormat: TimeFormat
  onChange: (value: string) => void
  disabled?: boolean
  invalid?: boolean
  className?: string
  "aria-describedby"?: string
}

/**
 * Accessible clock-time picker that displays 12-hour or 24-hour controls while
 * always emitting the canonical 24-hour `HH:mm` value.
 */
export function TimeField({
  id,
  label,
  value,
  timeFormat,
  onChange,
  disabled = false,
  invalid = false,
  className,
  "aria-describedby": ariaDescribedBy,
}: TimeFieldProps) {
  const uses12Hour = timeFormat === "12h"
  const normalizedValue = parseTimeValue(value) ? value : "00:00"

  return (
    <div
      role="group"
      aria-labelledby={`${id}-label`}
      className={cn("flex flex-col gap-1.5", className)}
    >
      <Label id={`${id}-label`} htmlFor={id}>
        {label}
      </Label>
      <TimePicker
        id={id}
        value={normalizedValue}
        onValueChange={(next) => {
          if (next) onChange(next)
        }}
        hourCycle={uses12Hour ? 12 : 24}
        granularity="minute"
        disabled={disabled}
        invalid={invalid}
        aria-labelledby={`${id}-label`}
        aria-describedby={ariaDescribedBy}
      >
        <TimePickerTrigger />
        <TimePickerContent>
          <TimePickerColumns />
          <TimePickerFooter>
            <TimePickerNow />
            <TimePickerConfirm />
          </TimePickerFooter>
        </TimePickerContent>
      </TimePicker>
    </div>
  )
}
