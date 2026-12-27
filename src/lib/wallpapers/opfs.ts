import { isNotFoundError, isOpfsSupported } from "@/lib/common/opfs"

export { isNotFoundError, isOpfsSupported }

const WALLPAPER_DIRECTORY = "wallpapers"
const pendingOperations = new Set<Promise<unknown>>()
let operationsSuspended = false

/** Error thrown when a wallpaper file write or delete starts during a reset. */
export const WALLPAPER_OPERATIONS_SUSPENDED_MESSAGE =
  "Wallpaper operations are paused while site data is reset."

function trackOperation<T>(operation: () => Promise<T>) {
  if (operationsSuspended) {
    return Promise.reject(new Error(WALLPAPER_OPERATIONS_SUSPENDED_MESSAGE))
  }
  const promise = operation()
  pendingOperations.add(promise)
  void promise.then(
    () => pendingOperations.delete(promise),
    () => pendingOperations.delete(promise)
  )
  return promise
}

/** Prevents new wallpaper writes and deletes from starting. */
export function suspendWallpaperOperations() {
  operationsSuspended = true
}

/** Allows wallpaper writes and deletes again after an aborted reset. */
export function resumeWallpaperOperations() {
  operationsSuspended = false
}

/** Waits for in-flight wallpaper file writes and deletes to settle. */
export async function waitForPendingWallpaperOperations() {
  while (pendingOperations.size > 0) {
    await Promise.allSettled([...pendingOperations])
  }
}

async function getWallpaperDirectory() {
  const root = await navigator.storage.getDirectory()
  return root.getDirectoryHandle(WALLPAPER_DIRECTORY, { create: true })
}

/** Writes a wallpaper blob into the OPFS wallpaper directory. */
export function writeWallpaperFile(filename: string, blob: Blob) {
  return trackOperation(async () => {
    if (!isOpfsSupported()) {
      throw new Error("OPFS is not supported")
    }
    const directory = await getWallpaperDirectory()
    const handle = await directory.getFileHandle(filename, { create: true })
    const writable = await handle.createWritable()
    try {
      await writable.write(blob)
      await writable.close()
    } catch (error) {
      try {
        await writable.abort()
      } catch {
        // Preserve the original write/close failure.
      }
      throw error
    }
  })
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

/** Deletes a wallpaper file from OPFS, treating an absent file as deleted. */
export function deleteWallpaperFile(filename: string) {
  return trackOperation(async () => {
    if (!isOpfsSupported()) {
      throw new Error("OPFS is not supported")
    }
    const directory = await getWallpaperDirectory()
    try {
      await directory.removeEntry(filename)
    } catch (error) {
      if (!isNotFoundError(error)) throw error
    }
  })
}
