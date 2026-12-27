import * as React from "react"
import { CircleAlert, Info } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Switch } from "@/components/ui/switch"
import { SettingsSection } from "@/features/settings/components/settings-section"
import { SolarLocationStatus } from "@/features/settings/components/solar-location-status"
import { useSolarLocationRequest } from "@/features/settings/hooks/use-solar-location-request"
import { ThemePreviewCard } from "@/components/theme-preview-card"
import { WallpaperFitPicker } from "@/features/settings/components/wallpaper-fit-picker"
import { WallpaperGrid } from "@/features/settings/components/wallpaper-grid"
import { WallpaperSlideshowControls } from "@/features/settings/components/wallpaper-slideshow-controls"
import { useTheme } from "@/hooks/use-theme"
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
  const { theme, resolvedTheme, setTheme } = useTheme()
  const {
    locating,
    error: locationError,
    cancel: cancelLocationRequest,
    requestLocation,
  } = useSolarLocationRequest()
  const autoTheme = theme === "sunrise-to-sunset"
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

  const handleSelectTheme = React.useCallback(
    (theme: ResolvedTheme) => {
      cancelLocationRequest()
      setTheme(theme)
    },
    [cancelLocationRequest, setTheme]
  )

  const handleAutoThemeChange = React.useCallback(
    async (enabled: boolean) => {
      cancelLocationRequest()
      if (!enabled) {
        setTheme(resolvedTheme)
        return
      }
      const nextLocation = await requestLocation()
      if (nextLocation) setTheme("sunrise-to-sunset")
    },
    [cancelLocationRequest, requestLocation, resolvedTheme, setTheme]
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
                    onSelect={handleSelectTheme}
                  />
                )
              })}
            </div>

            <div className="flex flex-col gap-3 rounded-lg border border-border/60 bg-muted/20 p-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-0.5">
                  <h3 className="text-xs font-medium">Automatic</h3>
                  <p className="text-xs text-muted-foreground">
                    Use Light from sunrise to sunset and Dark at night.
                  </p>
                </div>
                <Switch
                  checked={autoTheme}
                  disabled={locating}
                  onCheckedChange={(checked) => {
                    void handleAutoThemeChange(checked)
                  }}
                  aria-label="Automatic theme"
                />
              </div>
              <SolarLocationStatus
                active={autoTheme}
                locating={locating}
                error={locationError}
              />
            </div>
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
