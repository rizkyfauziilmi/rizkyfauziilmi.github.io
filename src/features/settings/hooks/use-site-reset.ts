import * as React from "react"

import type { AuthProof } from "@/lib/session/auth"
import { clearSiteData, reloadPage } from "@/lib/system/site-data"
import {
  resumeWallpaperOperations,
  suspendWallpaperOperations,
  waitForPendingWallpaperOperations,
} from "@/lib/wallpapers/opfs"
import { useAuthStore } from "@/store/auth"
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

/**
 * Verifies the supplied password/fingerprint proof, then clears all site
 * storage and reloads to the first-visit onboarding state.
 */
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

  const resetSite = React.useCallback(
    async (proof: AuthProof, signal?: AbortSignal) => {
      if (pendingRef.current) return
      pendingRef.current = true
      setError(null)

      try {
        await useAuthStore.getState().verifyProof(proof)
      } catch (caught) {
        pendingRef.current = false
        if (mountedRef.current) setResetting(false)
        throw caught
      }

      if (signal?.aborted) {
        pendingRef.current = false
        return
      }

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
    },
    []
  )

  return {
    resetSite,
    resetting,
    error,
    clearError,
  }
}
