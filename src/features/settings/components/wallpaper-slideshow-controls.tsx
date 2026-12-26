import { Switch } from "@/components/ui/switch"
import { Toggle } from "@/components/ui/toggle"
import { SettingsSection } from "@/features/settings/components/settings-section"
import { useCountdown } from "@/hooks/use-countdown"
import {
  SLIDESHOW_INTERVAL_OPTIONS,
  canRunSlideshow,
  formatSlideshowCountdown,
} from "@/lib/wallpapers/slideshow"

type WallpaperSlideshowControlsProps = {
  userWallpaperCount: number
  enabled: boolean
  intervalMs: number
  nextSlideAt: number | null
  onEnabledChange: (enabled: boolean) => void
  onIntervalChange: (ms: number) => void
}

/** Slideshow toggle, interval presets, and live countdown for user wallpapers. */
export function WallpaperSlideshowControls({
  userWallpaperCount,
  enabled,
  intervalMs,
  nextSlideAt,
  onEnabledChange,
  onIntervalChange,
}: WallpaperSlideshowControlsProps) {
  const canEnable = canRunSlideshow(userWallpaperCount)
  const active = enabled && canEnable
  const remaining = useCountdown(active ? nextSlideAt : null)
  const countdown =
    nextSlideAt === null || remaining === null
      ? "Starting..."
      : `Next wallpaper in ${formatSlideshowCountdown(remaining)}`

  return (
    <SettingsSection
      id="slideshow"
      title="Slideshow"
      description={
        canEnable
          ? "Rotate your uploaded wallpapers automatically."
          : "Upload at least 2 wallpapers to enable slideshow."
      }
      action={
        <Switch
          checked={active}
          disabled={!canEnable}
          onCheckedChange={onEnabledChange}
          aria-label="Wallpaper slideshow"
        />
      }
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div
          role="group"
          aria-label="Slideshow interval"
          className="flex flex-wrap gap-1.5"
        >
          {SLIDESHOW_INTERVAL_OPTIONS.map((option) => (
            <Toggle
              key={option.ms}
              variant="outline"
              size="sm"
              pressed={intervalMs === option.ms}
              disabled={!canEnable}
              onPressedChange={() => onIntervalChange(option.ms)}
              aria-label={option.label}
              className="aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
            >
              {option.label}
            </Toggle>
          ))}
        </div>
        {active && (
          <span
            role="timer"
            aria-live="off"
            aria-label="Slideshow countdown"
            className="text-xs text-muted-foreground tabular-nums"
          >
            {countdown}
          </span>
        )}
      </div>
    </SettingsSection>
  )
}
