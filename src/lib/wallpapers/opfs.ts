const WALLPAPER_DIRECTORY = "wallpapers"

/** Returns whether the browser exposes the Origin Private File System. */
export function isOpfsSupported() {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.storage?.getDirectory === "function"
  )
}

async function getWallpaperDirectory() {
  const root = await navigator.storage.getDirectory()
  return root.getDirectoryHandle(WALLPAPER_DIRECTORY, { create: true })
}

/** Writes a wallpaper blob into the OPFS wallpaper directory. */
export async function writeWallpaperFile(filename: string, blob: Blob) {
  if (!isOpfsSupported()) {
    throw new Error("OPFS is not supported")
  }
  const directory = await getWallpaperDirectory()
  const handle = await directory.getFileHandle(filename, { create: true })
  const writable = await handle.createWritable()
  await writable.write(blob)
  await writable.close()
}

/** Reads a wallpaper file from the OPFS wallpaper directory. */
export async function readWallpaperFile(filename: string) {
  if (!isOpfsSupported()) {
    throw new Error("OPFS is not supported")
  }
  const directory = await getWallpaperDirectory()
  const handle = await directory.getFileHandle(filename)
  return handle.getFile()
}

/** Returns whether an error represents a missing OPFS entry. */
export function isNotFoundError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    (error as { name?: unknown }).name === "NotFoundError"
  )
}

/** Deletes a wallpaper file from OPFS, treating an absent file as deleted. */
export async function deleteWallpaperFile(filename: string) {
  if (!isOpfsSupported()) {
    throw new Error("OPFS is not supported")
  }
  const directory = await getWallpaperDirectory()
  try {
    await directory.removeEntry(filename)
  } catch (error) {
    if (!isNotFoundError(error)) throw error
  }
}
