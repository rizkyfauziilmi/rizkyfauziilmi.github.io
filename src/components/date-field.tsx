import * as React from "react"
import { format } from "date-fns"
import { CalendarIcon } from "lucide-react"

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

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/

/** Parses a canonical local `yyyy-MM-dd` key into a local Date, or undefined. */
export function parseDateKey(value: string): Date | undefined {
  if (!DATE_KEY_PATTERN.test(value)) return undefined
  const [year, month, day] = value.split("-").map(Number)
  const parsed = new Date(year, month - 1, day)
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return undefined
  }
  return parsed
}

type DateFieldProps = {
  id: string
  label: string
  /** Canonical local `yyyy-MM-dd` date key, or an empty string when unset. */
  value: string
  dateFormat?: string
  onChange: (value: string) => void
  disabled?: boolean
  invalid?: boolean
  placeholder?: string
  className?: string
  "aria-describedby"?: string
}

/**
 * Accessible ReUI-style date picker that displays the active OS date format
 * while emitting canonical local `yyyy-MM-dd` date keys.
 */
export function DateField({
  id,
  label,
  value,
  dateFormat = DEFAULT_DATE_FORMAT,
  onChange,
  disabled = false,
  invalid = false,
  placeholder = "Pick a date",
  className,
  "aria-describedby": ariaDescribedBy,
}: DateFieldProps) {
  const [open, setOpen] = React.useState(false)
  const weekStartsOn = useSettingsStore((state) => state.weekStartsOn)
  const selectedDate = parseDateKey(value)

  return (
    <div
      role="group"
      aria-labelledby={`${id}-label`}
      className={cn("flex flex-col gap-1.5", className)}
    >
      <Label id={`${id}-label`} htmlFor={id}>
        {label}
      </Label>
      <Popover open={open} onOpenChange={setOpen}>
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
          <span
            className={cn("truncate", !selectedDate && "text-muted-foreground")}
          >
            {selectedDate
              ? formatSelectedDate(selectedDate, dateFormat)
              : placeholder}
          </span>
          <CalendarIcon
            aria-hidden="true"
            className="opacity-60 transition-opacity group-hover/pick-date:opacity-100"
          />
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-0">
          <PopoverTitle className="sr-only">{label}</PopoverTitle>
          <Calendar
            mode="single"
            selected={selectedDate}
            weekStartsOn={weekStartsOn}
            defaultMonth={selectedDate}
            onSelect={(nextDate) => {
              if (!nextDate) return
              onChange(format(nextDate, "yyyy-MM-dd"))
              setOpen(false)
            }}
            autoFocus
          />
        </PopoverContent>
      </Popover>
    </div>
  )
}
