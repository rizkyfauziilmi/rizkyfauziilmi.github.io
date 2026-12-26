import { MusicPlaybackHost } from "@/components/music/music-playback-host"
import { Dock } from "@/features/dock/components/dock"
import { OnboardingScreen } from "@/features/onboarding/components/onboarding-screen"
import { SettingOsd } from "@/features/osd/components/setting-osd"
import { SessionActionsHost } from "@/features/session/components/actions/session-actions-host"
import { SessionOverlay } from "@/features/session/components/screens/session-overlay"
import { useAutoLock } from "@/features/session/hooks/use-auto-lock"
import { useShutdownSite } from "@/features/session/hooks/use-shutdown-site"
import { Brightness } from "@/features/theme/components/brightness"
import { NightLight } from "@/features/theme/components/night-light"
import { TopBar } from "@/features/top-bar/components/top-bar"
import { WindowLayer } from "@/features/window-manager/components/window-layer"
import { useNightLightSchedule } from "@/hooks/use-night-light-schedule"
import { useTheme } from "@/hooks/use-theme"
import { useWallpaperSlideshow } from "@/hooks/use-wallpaper-slideshow"
import { useWallpaperUrl } from "@/hooks/use-wallpaper-url"
import { renderAppContent } from "@/layouts/app-content"
import { resolveWallpaperId } from "@/lib/wallpapers/catalog"
import { getWallpaperFitStyle } from "@/lib/wallpapers/fit"
import { useAuthStore } from "@/store/auth"
import { useSessionStore } from "@/store/session"
import { useWallpapersStore } from "@/store/wallpapers"

function DesktopShell() {
  const screen = useSessionStore((state) => state.screen)
  const isDesktop = screen === "desktop"
  const { resolvedTheme } = useTheme()
  const selectedId = useWallpapersStore((state) => state.selectedId)
  const wallpapers = useWallpapersStore((state) => state.wallpapers)
  const fit = useWallpapersStore((state) => state.fit)
  const activeWallpaperId = resolveWallpaperId(
    selectedId,
    wallpapers,
    resolvedTheme
  )
  const { url: wallpaperUrl } = useWallpaperUrl(activeWallpaperId)

  useAutoLock()
  useNightLightSchedule()
  useShutdownSite()
  useWallpaperSlideshow()

  return (
    <div
      className="flex h-svh w-full flex-col overflow-hidden bg-background bg-[image:var(--wallpaper)] p-2 text-foreground sm:p-3"
      style={{
        ...getWallpaperFitStyle(fit),
        ...(wallpaperUrl ? { backgroundImage: `url("${wallpaperUrl}")` } : {}),
      }}
    >
      <MusicPlaybackHost />
      <div
        className="flex h-full w-full flex-col gap-2"
        inert={!isDesktop}
        aria-hidden={!isDesktop}
      >
        <TopBar />
        <main className="relative min-h-0 flex-1 overflow-hidden">
          <WindowLayer renderApp={renderAppContent} />
        </main>
        <Dock />
      </div>
      <SessionOverlay />
      <SessionActionsHost />
      <NightLight />
      <Brightness />
      <SettingOsd />
    </div>
  )
}

/**
 * Main desktop shell composing the top bar, window layer, dock, session
 * overlays, night light, brightness, and setting OSD. First visits show the
 * onboarding flow instead until setup completes.
 */
export function DesktopLayout() {
  const onboarded = useAuthStore((state) => state.onboarded)
  return onboarded ? <DesktopShell /> : <OnboardingScreen />
}
