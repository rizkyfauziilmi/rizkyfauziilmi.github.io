import * as React from "react"
import { CircleAlert, Info } from "lucide-react"

import { AutoThemeSection } from "@/components/auto-theme-section"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { ScrollArea } from "@/components/ui/scroll-area"
import { SettingsSection } from "@/features/settings/components/settings-section"
import { ThemePreviewCard } from "@/components/theme-preview-card"
import { WallpaperFitPicker } from "@/features/settings/components/wallpaper-fit-picker"
import { WallpaperGrid } from "@/features/settings/components/wallpaper-grid"
import { WallpaperSlideshowControls } from "@/features/settings/components/wallpaper-slideshow-controls"
import { useAutoTheme } from "@/hooks/use-auto-theme"
import { useWallpaperUrl } from "@/hooks/use-wallpaper-url"
import {
  getDefaultWallpaperUrl,
  isSystemWallpaperId,
  normalizeSelectedWallpaperId,
} from "@/lib/wallpapers/catalog"
import type { WallpaperFit } from "@/lib/wallpapers/fit"
import { isOpfsSupported } from "@/lib/wallpapers/opfs"
import { OPFS_UNAVAILABLE_MESSAGE } from "@/lib/wallpapers/validation"
import type { ResolvedTheme } from "@/lib/system/theme"
import { useWallpapersStore } from "@/store/wallpapers"

const THEME_OPTIONS: ResolvedTheme[] = ["light", "dark"]

/** Appearance settings for theme, wallpapers, fit mode, and slideshow. */
export function AppearancePage() {
  const {
    resolvedTheme,
    autoTheme,
    locating,
    locationError,
    selectTheme,
    setAutoTheme,
  } = useAutoTheme()
  const selectedId = useWallpapersStore((state) => state.selectedId)
  const wallpapers = useWallpapersStore((state) => state.wallpapers)
  const fit = useWallpapersStore((state) => state.fit)
  const slideshowEnabled = useWallpapersStore((state) => state.slideshowEnabled)
  const slideshowIntervalMs = useWallpapersStore(
    (state) => state.slideshowIntervalMs
  )
  const nextSlideAt = useWallpapersStore((state) => state.nextSlideAt)
  const selectWallpaper = useWallpapersStore((state) => state.selectWallpaper)
  const setFit = useWallpapersStore((state) => state.setFit)
  const setSlideshowEnabled = useWallpapersStore(
    (state) => state.setSlideshowEnabled
  )
  const setSlideshowInterval = useWallpapersStore(
    (state) => state.setSlideshowInterval
  )
  const addWallpaper = useWallpapersStore((state) => state.addWallpaper)
  const removeWallpaper = useWallpapersStore((state) => state.removeWallpaper)
  const [error, setError] = React.useState<string | null>(null)
  const [opfsSupported] = React.useState(() => isOpfsSupported())

  const selectedOptionId = normalizeSelectedWallpaperId(selectedId, wallpapers)
  const systemSelected = isSystemWallpaperId(selectedOptionId)
  const selectedWallpaper = useWallpaperUrl(
    systemSelected ? null : selectedOptionId
  )

  const handleSelectWallpaper = React.useCallback(
    (id: string) => {
      setError(null)
      selectWallpaper(id)
    },
    [selectWallpaper]
  )

  const handleFitChange = React.useCallback(
    (nextFit: WallpaperFit) => setFit(nextFit),
    [setFit]
  )

  const handleUpload = React.useCallback(
    async (file: File) => {
      setError(null)
      await addWallpaper(file)
    },
    [addWallpaper]
  )

  const handleRemove = React.useCallback(
    async (id: string) => {
      setError(null)
      await removeWallpaper(id)
    },
    [removeWallpaper]
  )

  const handleError = React.useCallback((message: string) => {
    setError(message)
  }, [])

  return (
    <ScrollArea className="h-full">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 p-5 @xl/settings:p-6 @3xl/settings:p-8">
        <header className="flex flex-col gap-1">
          <h1 className="cn-font-heading text-lg font-semibold">Appearance</h1>
          <p className="text-sm text-muted-foreground">
            Customize how the desktop looks.
          </p>
        </header>

        <div className="flex flex-col gap-4">
          <SettingsSection
            id="theme"
            title="Theme"
            description="Choose a light, dark, or automatic desktop."
          >
            <div className="grid grid-cols-1 gap-3 @md/settings:grid-cols-2">
              {THEME_OPTIONS.map((theme) => {
                const themeDefaultUrl = getDefaultWallpaperUrl(theme)
                return (
                  <ThemePreviewCard
                    key={theme}
                    theme={theme}
                    active={!autoTheme && resolvedTheme === theme}
                    wallpaperUrl={
                      systemSelected
                        ? themeDefaultUrl
                        : (selectedWallpaper.url ?? themeDefaultUrl)
                    }
                    wallpaperLoading={
                      !systemSelected && selectedWallpaper.loading
                    }
                    fit={fit}
                    onSelect={selectTheme}
                  />
                )
              })}
            </div>

            <AutoThemeSection
              checked={autoTheme}
              locating={locating}
              error={locationError}
              onCheckedChange={(checked) => {
                void setAutoTheme(checked)
              }}
            />
          </SettingsSection>

          <div className="grid grid-cols-1 gap-4 @lg/settings:grid-cols-2">
            <WallpaperFitPicker fit={fit} onChange={handleFitChange} />

            <WallpaperSlideshowControls
              userWallpaperCount={wallpapers.length}
              enabled={slideshowEnabled}
              intervalMs={slideshowIntervalMs}
              nextSlideAt={nextSlideAt}
              onEnabledChange={setSlideshowEnabled}
              onIntervalChange={setSlideshowInterval}
            />
          </div>

          <SettingsSection
            id="wallpaper"
            title="Wallpaper"
            description="Pick a built-in wallpaper or upload your own."
          >
            {!opfsSupported && (
              <Alert>
                <Info aria-hidden="true" />
                <AlertTitle>Wallpaper storage unavailable</AlertTitle>
                <AlertDescription>{OPFS_UNAVAILABLE_MESSAGE}</AlertDescription>
              </Alert>
            )}

            {error && (
              <Alert variant="destructive">
                <CircleAlert aria-hidden="true" />
                <AlertTitle>Wallpaper update failed</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <WallpaperGrid
              activeId={selectedOptionId}
              wallpapers={wallpapers}
              opfsSupported={opfsSupported}
              onSelect={handleSelectWallpaper}
              onUpload={handleUpload}
              onRemove={handleRemove}
              onError={handleError}
            />
          </SettingsSection>
        </div>
      </div>
    </ScrollArea>
  )
}
