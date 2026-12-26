import * as React from "react"

import { clearSiteData, reloadPage } from "@/lib/system/site-data"
import {
  resumeWallpaperOperations,
  suspendWallpaperOperations,
  waitForPendingWallpaperOperations,
} from "@/lib/wallpapers/opfs"
import { resumePersistence, suspendPersistence } from "@/store/storage"

/** User-facing error when resetting site data fails. */
export const SITE_RESET_ERROR_MESSAGE = "Could not reset site data. Try again."

async function resetSiteToFirstVisit() {
  suspendPersistence()
  suspendWallpaperOperations()
  try {
    await waitForPendingWallpaperOperations()
    await clearSiteData()
    reloadPage()
  } catch (error) {
    resumePersistence()
    resumeWallpaperOperations()
    throw error
  }
}

/** Clears all site storage and reloads, returning the app to its first-visit state. */
export function useSiteReset() {
  const [resetting, setResetting] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const pendingRef = React.useRef(false)
  const mountedRef = React.useRef(true)

  React.useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const clearError = React.useCallback(() => setError(null), [])

  const resetSite = React.useCallback(async () => {
    if (pendingRef.current) return
    pendingRef.current = true
    setError(null)
    setResetting(true)

    try {
      await resetSiteToFirstVisit()
    } catch (caught) {
      console.error("[settings] site reset failed", caught)
      pendingRef.current = false
      if (!mountedRef.current) return
      setResetting(false)
      setError(SITE_RESET_ERROR_MESSAGE)
    }
  }, [])

  return {
    resetSite,
    resetting,
    error,
    clearError,
  }
}
