import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { FieldDescription, FieldError } from "@/components/ui/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { formatDate } from "@/lib/common/date"
import {
  DATE_FORMAT_PRESETS,
  validateDateFormat,
} from "@/lib/system/date-format"

const SAMPLE_DATE = new Date(2026, 11, 27)

type DateFormatPickerProps = {
  id: string
  /** Current date-fns pattern, including an in-progress custom value. */
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}

/**
 * Preset and custom date-fns pattern picker with live validation and a
 * sample output. The parent decides whether valid changes are applied.
 */
export function DateFormatPicker({
  id,
  value,
  onChange,
  disabled = false,
}: DateFormatPickerProps) {
  const validation = validateDateFormat(value)
  const trimmed = value.trim()
  const selectedPreset = DATE_FORMAT_PRESETS.find(
    (preset) => preset.pattern === trimmed
  )
  const describedBy = validation.valid ? `${id}-hint` : `${id}-error`
  const formatSelectValue = (selected: unknown) => {
    const preset = DATE_FORMAT_PRESETS.find((option) => option.id === selected)
    return preset ? `${preset.pattern} — ${preset.label}` : "Custom format"
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${id}-preset`}>Preset</Label>
        <Select
          value={selectedPreset?.id ?? null}
          onValueChange={(next) => {
            const preset = DATE_FORMAT_PRESETS.find(
              (option) => option.id === next
            )
            if (preset) onChange(preset.pattern)
          }}
          disabled={disabled}
        >
          <SelectTrigger
            id={`${id}-preset`}
            size="sm"
            className="w-full"
            aria-label="Date format preset"
          >
            <SelectValue placeholder="Custom format">
              {formatSelectValue}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {DATE_FORMAT_PRESETS.map((preset) => (
              <SelectItem key={preset.id} value={preset.id}>
                {preset.pattern} — {preset.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={id}>Custom format</Label>
        <Input
          id={id}
          value={value}
          disabled={disabled}
          spellCheck={false}
          autoComplete="off"
          placeholder="dd MMM yyyy"
          aria-invalid={validation.valid ? undefined : true}
          aria-describedby={describedBy}
          onChange={(event) => onChange(event.target.value)}
        />
        {validation.valid ? (
          <FieldDescription id={`${id}-hint`} className="text-xs">
            Sample: {formatDate(SAMPLE_DATE, validation.pattern)} · Pattern:{" "}
            <span className="font-mono">{validation.pattern}</span>
          </FieldDescription>
        ) : (
          <FieldError id={`${id}-error`} className="text-xs">
            {validation.error}
          </FieldError>
        )}
      </div>
    </div>
  )
}
