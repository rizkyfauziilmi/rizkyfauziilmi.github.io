import { Button } from "@/components/ui/button"
import type { ClockMode, TimeFormat } from "@/lib/system/os-clock"

type Choice<T extends string> = {
  value: T
  label: string
}

function ClockChoice<T extends string>({
  label,
  value,
  options,
  onChange,
  disabled = false,
}: {
  label: string
  value: T
  options: Array<Choice<T>>
  onChange: (value: T) => void
  disabled?: boolean
}) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-2 gap-2">
      {options.map((option) => {
        const active = option.value === value
        return (
          <Button
            key={option.value}
            type="button"
            variant={active ? "default" : "outline"}
            aria-pressed={active}
            disabled={disabled}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </Button>
        )
      })}
    </div>
  )
}

const TIME_FORMAT_OPTIONS: Array<Choice<TimeFormat>> = [
  { value: "12h", label: "12-hour" },
  { value: "24h", label: "24-hour" },
]

const CLOCK_MODE_OPTIONS: Array<Choice<ClockMode>> = [
  { value: "automatic", label: "Automatic" },
  { value: "manual", label: "Manual" },
]

/** Selects how clock times are displayed without changing stored values. */
export function TimeFormatPicker({
  value,
  onChange,
  disabled,
}: {
  value: TimeFormat
  onChange: (value: TimeFormat) => void
  disabled?: boolean
}) {
  return (
    <ClockChoice
      label="Time format"
      value={value}
      options={TIME_FORMAT_OPTIONS}
      onChange={onChange}
      disabled={disabled}
    />
  )
}

/** Selects whether the OS follows browser time or a manual clock offset. */
export function TimeSourcePicker({
  value,
  onChange,
  disabled,
}: {
  value: ClockMode
  onChange: (value: ClockMode) => void
  disabled?: boolean
}) {
  return (
    <ClockChoice
      label="Time source"
      value={value}
      options={CLOCK_MODE_OPTIONS}
      onChange={onChange}
      disabled={disabled}
    />
  )
}
