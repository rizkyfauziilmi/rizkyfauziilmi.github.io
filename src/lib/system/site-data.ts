import { isNotFoundError, isOpfsSupported } from "@/lib/common/opfs"

type IterableDirectoryHandle = FileSystemDirectoryHandle & {
  entries: () => AsyncIterable<[string, FileSystemHandle]>
}

async function clearOpfsRoot() {
  if (!isOpfsSupported()) return

  const root =
    (await navigator.storage.getDirectory()) as IterableDirectoryHandle
  for await (const [name] of root.entries()) {
    try {
      await root.removeEntry(name, { recursive: true })
    } catch (error) {
      if (!isNotFoundError(error)) throw error
    }
  }
}

/**
 * Clears all persisted data for this site: OPFS entries first, then local and
 * session storage. OPFS failures abort before browser storage is cleared.
 */
export async function clearSiteData() {
  await clearOpfsRoot()

  if (typeof window === "undefined") return
  window.localStorage.clear()
  window.sessionStorage.clear()
}

/** Reloads the page to boot every store from its fresh first-visit state. */
export function reloadPage() {
  if (typeof window === "undefined") return
  window.location.reload()
}
