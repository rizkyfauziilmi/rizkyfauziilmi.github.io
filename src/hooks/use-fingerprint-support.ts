import * as React from "react"

import { isFingerprintUnlockSupported } from "@/lib/session/fingerprint"

/** Async availability state for fingerprint-platform WebAuthn unlock. */
export type FingerprintSupport = "checking" | "supported" | "unsupported"

/**
 * Resolves whether a user-verifying platform authenticator is usable in this
 * browser. Returns `"unsupported"` for rejected or unavailable checks.
 */
export function useFingerprintSupport(): FingerprintSupport {
  const [support, setSupport] = React.useState<FingerprintSupport>("checking")

  React.useEffect(() => {
    let cancelled = false
    void isFingerprintUnlockSupported()
      .then((available) => {
        if (!cancelled) setSupport(available ? "supported" : "unsupported")
      })
      .catch(() => {
        if (!cancelled) setSupport("unsupported")
      })

    return () => {
      cancelled = true
    }
  }, [])

  return support
}
