import {
  getNightLightColor,
  getNightLightOpacity,
} from "@/lib/system/night-light"

type NightLightPreviewProps = {
  strength: number
  temperature: number
}

function PreviewScene() {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 overflow-hidden bg-gradient-to-br from-sky-200 via-rose-100 to-amber-100"
    >
      <div className="absolute -top-5 -right-4 size-16 rounded-full bg-white/60" />
      <div className="absolute -bottom-6 -left-4 size-20 rounded-full bg-emerald-200/70" />
      <div className="absolute inset-x-2 top-2 flex h-3 items-center gap-1 rounded-md bg-white/80 px-1 shadow-sm">
        <span className="size-1 rounded-full bg-rose-400" />
        <span className="size-1 rounded-full bg-amber-400" />
        <span className="size-1 rounded-full bg-emerald-400" />
      </div>
      <div className="absolute top-7 left-2 flex w-[46%] flex-col gap-1 rounded-md bg-white/75 p-1.5 shadow-sm">
        <span className="h-1 w-2/3 rounded-full bg-slate-400/70" />
        <span className="h-1 w-full rounded-full bg-slate-300/70" />
        <span className="h-1 w-1/2 rounded-full bg-slate-300/70" />
      </div>
      <div className="absolute right-2 bottom-3 flex h-5 w-[38%] flex-col justify-center gap-1 rounded-md bg-slate-800/80 px-1.5 shadow-sm">
        <span className="h-1 w-full rounded-full bg-sky-300/80" />
        <span className="h-1 w-2/3 rounded-full bg-emerald-300/80" />
      </div>
      <div className="absolute inset-x-0 bottom-1 flex justify-center gap-1">
        <span className="size-2 rounded-sm bg-white/85 shadow-sm" />
        <span className="size-2 rounded-sm bg-white/85 shadow-sm" />
        <span className="size-2 rounded-sm bg-white/85 shadow-sm" />
      </div>
    </div>
  )
}

/** Side-by-side mini desktop preview for Night Light strength and color. */
export function NightLightPreview({
  strength,
  temperature,
}: NightLightPreviewProps) {
  const roundedStrength = Math.round(strength)
  const roundedTemperature = Math.round(temperature)
  const opacity = getNightLightOpacity(strength)

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-medium">Preview</span>
        <span className="text-[11px] text-muted-foreground tabular-nums">
          {roundedStrength}% · {roundedTemperature} K
        </span>
      </div>
      <div
        role="img"
        aria-label={`Night Light preview: ${roundedStrength}% strength at ${roundedTemperature} K`}
        data-slot="night-light-preview"
        className="relative grid h-28 grid-cols-2 overflow-hidden rounded-lg border border-border/60 bg-muted"
      >
        <div className="relative">
          <PreviewScene />
        </div>
        <div className="relative isolate overflow-hidden border-l border-border/60">
          <PreviewScene />
          <div
            aria-hidden="true"
            data-slot="night-light-preview-overlay"
            style={{
              backgroundColor: getNightLightColor(temperature),
              opacity,
            }}
            className="pointer-events-none absolute inset-0 mix-blend-multiply transition-[opacity,background-color] duration-200 ease-out motion-reduce:transition-none"
          />
        </div>
        <span
          aria-hidden="true"
          className="absolute top-1.5 left-1.5 rounded bg-background/80 px-1.5 py-0.5 text-[10px] font-medium text-foreground shadow-sm"
        >
          Original
        </span>
        <span
          aria-hidden="true"
          className="absolute top-1.5 right-1.5 rounded bg-background/80 px-1.5 py-0.5 text-[10px] font-medium text-foreground shadow-sm"
        >
          Night Light
        </span>
      </div>
    </div>
  )
}
