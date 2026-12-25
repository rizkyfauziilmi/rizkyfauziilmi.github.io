import { Toggle } from "@/components/ui/toggle"
import { WALLPAPER_FIT_OPTIONS, type WallpaperFit } from "@/lib/wallpapers/fit"

type WallpaperFitPickerProps = {
  fit: WallpaperFit
  onChange: (fit: WallpaperFit) => void
}

/** Segmented control for choosing how wallpapers scale on the desktop. */
export function WallpaperFitPicker({ fit, onChange }: WallpaperFitPickerProps) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-0.5">
        <h3 id="wallpaper-fit-heading" className="text-xs font-medium">
          Fit
        </h3>
        <p className="text-xs text-muted-foreground">
          Choose how the wallpaper scales on the desktop.
        </p>
      </div>
      <div
        role="group"
        aria-labelledby="wallpaper-fit-heading"
        className="flex flex-wrap gap-1.5"
      >
        {WALLPAPER_FIT_OPTIONS.map((option) => (
          <Toggle
            key={option.id}
            variant="outline"
            size="sm"
            pressed={fit === option.id}
            onPressedChange={() => onChange(option.id)}
            aria-label={option.label}
            title={option.description}
            className="aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
          >
            {option.label}
          </Toggle>
        ))}
      </div>
    </div>
  )
}
