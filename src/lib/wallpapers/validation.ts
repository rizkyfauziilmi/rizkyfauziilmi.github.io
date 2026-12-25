export const WALLPAPER_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const

export const MAX_WALLPAPER_SIZE_BYTES = 25 * 1024 * 1024

export type WallpaperFileError = "empty" | "type" | "size"

const WALLPAPER_FILE_ERROR_MESSAGES: Record<WallpaperFileError, string> = {
  empty: "The selected wallpaper file is empty.",
  type: "Choose a PNG, JPEG, or WebP image.",
  size: "Wallpaper must be 25 MB or smaller.",
}

export const OPFS_UNAVAILABLE_MESSAGE =
  "Wallpaper storage is not supported in this browser."
export const INVALID_WALLPAPER_IMAGE_MESSAGE =
  "The selected file could not be read as an image."
export const WALLPAPER_SAVE_ERROR_MESSAGE =
  "Could not save the wallpaper to storage."
export const WALLPAPER_DELETE_ERROR_MESSAGE =
  "Could not delete the wallpaper from storage."
export const BUILTIN_WALLPAPER_DELETE_MESSAGE =
  "Built-in wallpapers cannot be deleted."
export const UNKNOWN_WALLPAPER_ERROR_MESSAGE =
  "Something went wrong while updating wallpapers."

/** Validates wallpaper file type and size before reading or storing it. */
export function validateWallpaperFile(
  file: Pick<File, "type" | "size">
): WallpaperFileError | null {
  if (file.size === 0) return "empty"
  if (!(WALLPAPER_MIME_TYPES as readonly string[]).includes(file.type)) {
    return "type"
  }
  if (file.size > MAX_WALLPAPER_SIZE_BYTES) return "size"
  return null
}

/** Returns the user-facing message for a failed wallpaper validation. */
export function getWallpaperFileErrorMessage(error: WallpaperFileError) {
  return WALLPAPER_FILE_ERROR_MESSAGES[error]
}

/** Checks that a browser can decode the image blob when the API is available. */
export async function canDecodeWallpaperImage(blob: Blob) {
  if (typeof createImageBitmap !== "function") return true
  try {
    const bitmap = await createImageBitmap(blob)
    bitmap.close()
    return true
  } catch {
    return false
  }
}

/** Extracts a displayable message from an unknown action rejection. */
export function getWallpaperErrorMessage(error: unknown) {
  if (error instanceof Error && error.message) {
    return error.message
  }
  return UNKNOWN_WALLPAPER_ERROR_MESSAGE
}
