import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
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
    <ToggleGroup
      aria-label={label}
      value={[value]}
      onValueChange={(values) => {
        const next = values[0] as T | undefined
        if (next && next !== value) onChange(next)
      }}
      disabled={disabled}
      className="grid w-full grid-cols-2 gap-2"
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          variant="outline"
          className="w-full aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
        >
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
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

/** Toggles seconds in wall-clock displays without changing stored time values. */
export function ShowSecondsSwitch({
  id,
  checked,
  onCheckedChange,
  disabled,
}: {
  id: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  disabled?: boolean
}) {
  const descriptionId = `${id}-description`

  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-muted/20 p-3">
      <div className="flex flex-col gap-0.5">
        <Label htmlFor={id} className="text-xs font-medium">
          Show seconds
        </Label>
        <p id={descriptionId} className="text-xs text-muted-foreground">
          Include seconds in clock displays across the desktop.
        </p>
      </div>
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        aria-describedby={descriptionId}
      />
    </div>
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
