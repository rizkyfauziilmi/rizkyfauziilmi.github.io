import type { UserWallpaper } from "@/lib/wallpapers/catalog"

export type SlideshowIntervalOption = {
  ms: number
  label: string
}

/** Preset delays between slideshow wallpaper changes. */
export const SLIDESHOW_INTERVAL_OPTIONS: SlideshowIntervalOption[] = [
  { ms: 15_000, label: "15s" },
  { ms: 30_000, label: "30s" },
  { ms: 60_000, label: "1m" },
  { ms: 300_000, label: "5m" },
  { ms: 900_000, label: "15m" },
  { ms: 1_800_000, label: "30m" },
]

export const DEFAULT_SLIDESHOW_INTERVAL_MS = 30_000

/** Slideshow needs at least two user wallpapers to be useful. */
export const MIN_SLIDESHOW_WALLPAPERS = 2

/** Returns whether a user wallpaper count can run a slideshow. */
export function canRunSlideshow(userWallpaperCount: number) {
  return userWallpaperCount >= MIN_SLIDESHOW_WALLPAPERS
}

/** Returns whether a value is one of the supported slideshow delays. */
export function isSlideshowInterval(value: unknown): value is number {
  return SLIDESHOW_INTERVAL_OPTIONS.some((option) => option.ms === value)
}

/** Falls back to the default delay for missing or unsupported values. */
export function normalizeSlideshowInterval(value: unknown) {
  return isSlideshowInterval(value) ? value : DEFAULT_SLIDESHOW_INTERVAL_MS
}

/** Slideshow rotates only through the user's uploaded wallpapers. */
export function getSlideshowWallpaperIds(wallpapers: UserWallpaper[]) {
  return wallpapers.map((wallpaper) => wallpaper.id)
}

/** Returns the next wallpaper id in rotation, wrapping around, or null when empty. */
export function getNextSlideshowId(
  currentId: string,
  eligibleIds: string[]
): string | null {
  if (eligibleIds.length === 0) return null
  const index = eligibleIds.indexOf(currentId)
  if (index === -1) return eligibleIds[0]!
  return eligibleIds[(index + 1) % eligibleIds.length]!
}

/** Formats remaining milliseconds as an m:ss countdown. */
export function formatSlideshowCountdown(remainingMs: number) {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${String(seconds).padStart(2, "0")}`
}
