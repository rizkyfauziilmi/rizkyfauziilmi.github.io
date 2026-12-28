import { Label } from "@/components/ui/label"
import {
  TimePicker,
  TimePickerClear,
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
  /** Canonical 24-hour `HH:mm` value, or an empty string when clearable. */
  value: string
  timeFormat: TimeFormat
  onChange: (value: string) => void
  disabled?: boolean
  invalid?: boolean
  /** Allows clearing the value to an empty string instead of falling back to midnight. */
  clearable?: boolean
  /** Text shown while a clearable field has no value. */
  placeholder?: string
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
  clearable = false,
  placeholder,
  className,
  "aria-describedby": ariaDescribedBy,
}: TimeFieldProps) {
  const uses12Hour = timeFormat === "12h"
  const parsedValue = parseTimeValue(value)
  const normalizedValue = parsedValue ? value : clearable ? null : "00:00"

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
          else if (clearable) onChange("")
        }}
        hourCycle={uses12Hour ? 12 : 24}
        granularity="minute"
        disabled={disabled}
        invalid={invalid}
        aria-labelledby={`${id}-label`}
        aria-describedby={ariaDescribedBy}
      >
        <TimePickerTrigger placeholder={placeholder} />
        <TimePickerContent>
          <TimePickerColumns />
          <TimePickerFooter>
            <TimePickerNow />
            {clearable ? <TimePickerClear /> : null}
            <TimePickerConfirm />
          </TimePickerFooter>
        </TimePickerContent>
      </TimePicker>
    </div>
  )
}
