import {
  AlignCenter,
  Expand,
  LayoutGrid,
  Scaling,
  Shrink,
  type LucideIcon,
} from "lucide-react"

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { SettingsSection } from "@/features/settings/components/settings-section"
import { WALLPAPER_FIT_OPTIONS, type WallpaperFit } from "@/lib/wallpapers/fit"

const FIT_ICONS: Record<WallpaperFit, LucideIcon> = {
  cover: Expand,
  contain: Shrink,
  stretch: Scaling,
  center: AlignCenter,
  tile: LayoutGrid,
}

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
      <ToggleGroup
        aria-labelledby="wallpaper-fit-heading"
        value={[fit]}
        onValueChange={(values) => {
          const next = values[0] as WallpaperFit | undefined
          if (next && next !== fit) onChange(next)
        }}
        className="flex-wrap gap-1.5"
      >
        {WALLPAPER_FIT_OPTIONS.map((option) => {
          const Icon = FIT_ICONS[option.id]
          return (
            <ToggleGroupItem
              key={option.id}
              value={option.id}
              variant="outline"
              size="sm"
              aria-label={option.label}
              title={option.description}
              className="aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
            >
              <Icon data-icon="inline-start" aria-hidden="true" />
              {option.label}
            </ToggleGroupItem>
          )
        })}
      </ToggleGroup>
    </SettingsSection>
  )
}
