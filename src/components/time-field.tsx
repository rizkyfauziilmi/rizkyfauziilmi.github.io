import { Label } from "@/components/ui/label"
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
  className?: string
  "aria-describedby"?: string
}

const HOURS_24 = Array.from({ length: 24 }, (_, hour) =>
  String(hour).padStart(2, "0")
)
const HOURS_12 = Array.from({ length: 12 }, (_, index) =>
  String(index === 0 ? 12 : index).padStart(2, "0")
)
const MINUTES = Array.from({ length: 60 }, (_, minute) =>
  String(minute).padStart(2, "0")
)

function parseValue(value: string) {
  return parseTimeValue(value) ?? { hour: 0, minute: 0 }
}

function toCanonical(hour: number, minute: number) {
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`
}

function to12Hour(hour: number) {
  const display = hour % 12
  return display === 0 ? 12 : display
}

const selectClassName =
  "h-8 rounded-lg border border-input bg-transparent px-2 text-sm tabular-nums outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30"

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
  className,
  "aria-describedby": ariaDescribedBy,
}: TimeFieldProps) {
  const { hour, minute } = parseValue(value)
  const uses12Hour = timeFormat === "12h"
  const displayHour = uses12Hour ? to12Hour(hour) : hour
  const period = hour >= 12 ? "PM" : "AM"
  const hours = uses12Hour ? HOURS_12 : HOURS_24
  const hourValue = uses12Hour
    ? String(displayHour).padStart(2, "0")
    : String(hour).padStart(2, "0")

  const emit = (nextHour: number, nextMinute: number) => {
    onChange(toCanonical(nextHour, nextMinute))
  }

  return (
    <div
      role="group"
      aria-labelledby={`${id}-label`}
      className={cn("flex flex-col gap-1.5", className)}
    >
      <Label id={`${id}-label`} htmlFor={`${id}-hour`}>
        {label}
      </Label>
      <div className="flex items-center gap-1.5">
        <select
          id={`${id}-hour`}
          aria-label={`${label} hour`}
          aria-describedby={ariaDescribedBy}
          value={hourValue}
          disabled={disabled}
          onChange={(event) => {
            const selected = Number(event.target.value)
            const nextHour = uses12Hour
              ? (selected % 12) + (period === "PM" ? 12 : 0)
              : selected
            emit(nextHour, minute)
          }}
          className={selectClassName}
        >
          {hours.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <span aria-hidden="true" className="text-sm text-muted-foreground">
          :
        </span>
        <select
          aria-label={`${label} minute`}
          aria-describedby={ariaDescribedBy}
          value={String(minute).padStart(2, "0")}
          disabled={disabled}
          onChange={(event) => {
            emit(hour, Number(event.target.value))
          }}
          className={selectClassName}
        >
          {MINUTES.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        {uses12Hour ? (
          <select
            aria-label={`${label} period`}
            aria-describedby={ariaDescribedBy}
            value={period}
            disabled={disabled}
            onChange={(event) => {
              const nextPeriod = event.target.value
              const baseHour = to12Hour(hour) % 12
              emit(baseHour + (nextPeriod === "PM" ? 12 : 0), minute)
            }}
            className={cn(selectClassName, "bg-background")}
          >
            <option value="AM">AM</option>
            <option value="PM">PM</option>
          </select>
        ) : null}
      </div>
    </div>
  )
}
