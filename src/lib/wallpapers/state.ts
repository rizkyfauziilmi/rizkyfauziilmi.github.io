import {
  SYSTEM_WALLPAPER_ID,
  isBuiltinWallpaperId,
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0
}

function normalizeUserWallpaper(value: unknown): UserWallpaper | null {
  if (!isRecord(value)) return null
  const { id, name, mime, filename, size, createdAt } = value
  if (
    !isNonEmptyString(id) ||
    isBuiltinWallpaperId(id) ||
    !isNonEmptyString(name) ||
    !isNonEmptyString(mime) ||
    !isNonEmptyString(filename) ||
    typeof size !== "number" ||
    !Number.isFinite(size) ||
    size < 0 ||
    typeof createdAt !== "number" ||
    !Number.isFinite(createdAt) ||
    createdAt < 0
  ) {
    return null
  }
  return { id, name, mime, filename, size, createdAt }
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
  const wallpapers: UserWallpaper[] = []
  if (Array.isArray(record.wallpapers)) {
    const seen = new Set<string>()
    for (const entry of record.wallpapers) {
      const wallpaper = normalizeUserWallpaper(entry)
      if (!wallpaper || seen.has(wallpaper.id)) continue
      seen.add(wallpaper.id)
      wallpapers.push(wallpaper)
    }
  }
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
