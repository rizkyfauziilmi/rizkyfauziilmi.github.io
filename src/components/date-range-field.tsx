import { format } from "date-fns"
import { CalendarIcon } from "lucide-react"

import { parseDateKey } from "@/components/date-field"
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
import { cn } from "@/lib/utils"
import { useSettingsStore } from "@/store/settings"

type DateRangeFieldProps = {
  id: string
  label: string
  /** Canonical local start date key in `yyyy-MM-dd` form. */
  startValue: string
  /** Canonical local inclusive end date key in `yyyy-MM-dd` form. */
  endValue: string
  dateFormat?: string
  onChange: (startValue: string, endValue: string) => void
  disabled?: boolean
  invalid?: boolean
  placeholder?: string
  className?: string
  "aria-describedby"?: string
}

/**
 * Full-width dual-month range date picker using a Calendar range popover that
 * emits canonical local `yyyy-MM-dd` start/end date keys. Past dates remain
 * selectable so events can be backfilled or edited.
 */
export function DateRangeField({
  id,
  label,
  startValue,
  endValue,
  dateFormat = DEFAULT_DATE_FORMAT,
  onChange,
  disabled = false,
  invalid = false,
  placeholder = "Pick a date range",
  className,
  "aria-describedby": ariaDescribedBy,
}: DateRangeFieldProps) {
  const weekStartsOn = useSettingsStore((state) => state.weekStartsOn)
  const start = parseDateKey(startValue)
  const end = parseDateKey(endValue)

  const selected = start ? { from: start, to: end ?? start } : undefined

  const labelText = start
    ? end && end.getTime() !== start.getTime()
      ? `${formatSelectedDate(start, dateFormat)} – ${formatSelectedDate(end, dateFormat)}`
      : formatSelectedDate(start, dateFormat)
    : placeholder

  return (
    <div
      role="group"
      aria-labelledby={`${id}-label`}
      className={cn("flex w-full flex-col gap-1.5", className)}
    >
      <Label id={`${id}-label`} htmlFor={id}>
        {label}
      </Label>
      <Popover>
        <PopoverTrigger
          render={
            <Button
              id={id}
              type="button"
              variant="outline"
              disabled={disabled}
              aria-invalid={invalid || undefined}
              aria-describedby={ariaDescribedBy}
              className="group/pick-date w-full justify-between font-normal"
            />
          }
        >
          <span className={cn("truncate", !start && "text-muted-foreground")}>
            {labelText}
          </span>
          <CalendarIcon
            aria-hidden="true"
            className="opacity-60 transition-opacity group-hover/pick-date:opacity-100"
          />
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-0">
          <PopoverTitle className="sr-only">{label}</PopoverTitle>
          <Calendar
            mode="range"
            selected={selected}
            weekStartsOn={weekStartsOn}
            defaultMonth={start}
            numberOfMonths={2}
            onSelect={(range) => {
              if (!range?.from) return
              onChange(
                format(range.from, "yyyy-MM-dd"),
                format(range.to ?? range.from, "yyyy-MM-dd")
              )
            }}
          />
        </PopoverContent>
      </Popover>
    </div>
  )
}
