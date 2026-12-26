import * as React from "react"

import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"

type SettingSliderProps = {
  label: string
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  formatValue?: (value: number) => string
  description?: string
}

function formatPercent(value: number) {
  return `${Math.round(value)}%`
}

/** Labeled slider row for Settings pages with a live value readout. */
export function SettingSlider({
  label,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  formatValue = formatPercent,
  description,
}: SettingSliderProps) {
  const labelId = React.useId()

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <Label id={labelId} className="text-xs font-medium">
          {label}
        </Label>
        <span className="text-xs text-muted-foreground tabular-nums">
          {formatValue(value)}
        </span>
      </div>
      <Slider
        aria-labelledby={labelId}
        min={min}
        max={max}
        step={step}
        value={[value]}
        onValueChange={(next) => onChange(Array.isArray(next) ? next[0] : next)}
      />
      {description ? (
        <p className="text-xs text-muted-foreground">{description}</p>
      ) : null}
    </div>
  )
}
