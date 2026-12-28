import { AutoThemeSection } from "@/components/auto-theme-section"
import { Button } from "@/components/ui/button"
import { ThemePreviewCard } from "@/components/theme-preview-card"
import { useWallpaperUrl } from "@/hooks/use-wallpaper-url"
import {
  getDefaultWallpaperUrl,
  isSystemWallpaperId,
  normalizeSelectedWallpaperId,
} from "@/lib/wallpapers/catalog"
import type { ResolvedTheme } from "@/lib/system/theme"
import { useWallpapersStore } from "@/store/wallpapers"

const THEME_OPTIONS: ResolvedTheme[] = ["light", "dark"]

type OnboardingThemeStepProps = {
  activeTheme: ResolvedTheme
  autoTheme: boolean
  locating: boolean
  locationError: string | null
  onSelectTheme: (theme: ResolvedTheme) => void
  onAutoThemeChange: (enabled: boolean) => void
  onBack: () => void
  onNext: () => void
}

/** Second onboarding step that previews and selects the light, dark, or automatic theme. */
export function OnboardingThemeStep({
  activeTheme,
  autoTheme,
  locating,
  locationError,
  onSelectTheme,
  onAutoThemeChange,
  onBack,
  onNext,
}: OnboardingThemeStepProps) {
  const selectedId = useWallpapersStore((state) => state.selectedId)
  const wallpapers = useWallpapersStore((state) => state.wallpapers)
  const fit = useWallpapersStore((state) => state.fit)
  const selectedOptionId = normalizeSelectedWallpaperId(selectedId, wallpapers)
  const systemSelected = isSystemWallpaperId(selectedOptionId)
  const selectedWallpaper = useWallpaperUrl(
    systemSelected ? null : selectedOptionId
  )

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {THEME_OPTIONS.map((theme) => {
          const themeDefaultUrl = getDefaultWallpaperUrl(theme)
          return (
            <ThemePreviewCard
              key={theme}
              theme={theme}
              active={!autoTheme && activeTheme === theme}
              wallpaperUrl={
                systemSelected
                  ? themeDefaultUrl
                  : (selectedWallpaper.url ?? themeDefaultUrl)
              }
              wallpaperLoading={!systemSelected && selectedWallpaper.loading}
              fit={fit}
              onSelect={onSelectTheme}
            />
          )
        })}
      </div>

      <AutoThemeSection
        checked={autoTheme}
        locating={locating}
        error={locationError}
        onCheckedChange={onAutoThemeChange}
      />

      <div className="flex items-center justify-between gap-2">
        <Button type="button" variant="outline" onClick={onBack}>
          Back
        </Button>
        <Button type="button" onClick={onNext}>
          Next
        </Button>
      </div>
    </div>
  )
}
