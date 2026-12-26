import type { UserWallpaper } from "@/lib/wallpapers/catalog"

const BYTE_UNITS = ["B", "KB", "MB", "GB", "TB"] as const

function normalizeBytes(bytes: number) {
  return Number.isFinite(bytes) && bytes > 0 ? bytes : 0
}

/** Sums user wallpaper count and metadata sizes, ignoring invalid values. */
export function getWallpaperStorageSummary(
  wallpapers: readonly UserWallpaper[]
): { count: number; totalBytes: number } {
  return wallpapers.reduce(
    (summary, wallpaper) => ({
      count: summary.count + 1,
      totalBytes: summary.totalBytes + normalizeBytes(wallpaper.size),
    }),
    { count: 0, totalBytes: 0 }
  )
}

/** Formats a byte count with binary units and a compact decimal precision. */
export function formatStorageBytes(bytes: number) {
  const safeBytes = normalizeBytes(bytes)
  if (safeBytes < 1024) return `${Math.round(safeBytes)} B`

  let value = safeBytes
  let unitIndex = 0
  while (value >= 1024 && unitIndex < BYTE_UNITS.length - 1) {
    value /= 1024
    unitIndex += 1
  }

  const formatted =
    value >= 10
      ? String(Math.round(value))
      : value.toFixed(1).replace(/\.0$/, "")
  return `${formatted} ${BYTE_UNITS[unitIndex]}`
}
