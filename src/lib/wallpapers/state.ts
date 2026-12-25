import {
  SYSTEM_WALLPAPER_ID,
  normalizeSelectedWallpaperId,
  type UserWallpaper,
} from "@/lib/wallpapers/catalog"
import {
  DEFAULT_WALLPAPER_FIT,
  normalizeWallpaperFit,
  type WallpaperFit,
} from "@/lib/wallpapers/fit"
import {
  DEFAULT_SLIDESHOW_INTERVAL_MS,
  canRunSlideshow,
  normalizeSlideshowInterval,
} from "@/lib/wallpapers/slideshow"

export type WallpapersData = {
  selectedId: string
  wallpapers: UserWallpaper[]
  fit: WallpaperFit
  slideshowEnabled: boolean
  slideshowIntervalMs: number
}

export const INITIAL_WALLPAPERS_DATA: WallpapersData = {
  selectedId: SYSTEM_WALLPAPER_ID,
  wallpapers: [],
  fit: DEFAULT_WALLPAPER_FIT,
  slideshowEnabled: false,
  slideshowIntervalMs: DEFAULT_SLIDESHOW_INTERVAL_MS,
}

/**
 * Normalizes persisted wallpaper state, migrating the legacy null selection to
 * the explicit system wallpaper and keeping slideshow off below two user files.
 */
export function normalizeWallpapersData(input: unknown): WallpapersData {
  const record =
    typeof input === "object" && input !== null
      ? (input as Partial<Record<keyof WallpapersData, unknown>>)
      : {}
  const wallpapers = Array.isArray(record.wallpapers)
    ? (record.wallpapers as UserWallpaper[])
    : []
  const rawSelectedId =
    typeof record.selectedId === "string" || record.selectedId === null
      ? record.selectedId
      : undefined

  return {
    selectedId: normalizeSelectedWallpaperId(rawSelectedId, wallpapers),
    wallpapers,
    fit: normalizeWallpaperFit(record.fit),
    slideshowEnabled:
      record.slideshowEnabled === true && canRunSlideshow(wallpapers.length),
    slideshowIntervalMs: normalizeSlideshowInterval(record.slideshowIntervalMs),
  }
}
