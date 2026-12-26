import { Toggle } from "@/components/ui/toggle"
import { SettingsSection } from "@/features/settings/components/settings-section"
import { WALLPAPER_FIT_OPTIONS, type WallpaperFit } from "@/lib/wallpapers/fit"

type WallpaperFitPickerProps = {
  fit: WallpaperFit
  onChange: (fit: WallpaperFit) => void
}

/** Segmented control for choosing how wallpapers scale on the desktop. */
export function WallpaperFitPicker({ fit, onChange }: WallpaperFitPickerProps) {
  return (
    <SettingsSection
      id="wallpaper-fit"
      title="Fit"
      description="Choose how the wallpaper scales on the desktop."
    >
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
    </SettingsSection>
  )
}
