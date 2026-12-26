import * as React from "react"
import { CircleAlert, Info } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { SettingsSection } from "@/features/settings/components/settings-section"
import { useFingerprintSupport } from "@/hooks/use-fingerprint-support"
import {
  FINGERPRINT_ENROLL_ERROR_MESSAGE,
  FINGERPRINT_UNSUPPORTED_MESSAGE,
  createFingerprintCredential,
} from "@/lib/session/fingerprint"
import { USER } from "@/lib/session/profile"
import { useSettingsStore } from "@/store/settings"

/**
 * Enrolls a WebAuthn platform credential for lock-screen fingerprint unlock.
 * The credential id is stored locally; biometric data never reaches the app.
 */
export function FingerprintSettings() {
  const fingerprintEnabled = useSettingsStore(
    (state) => state.fingerprintEnabled
  )
  const fingerprintCredentialId = useSettingsStore(
    (state) => state.fingerprintCredentialId
  )
  const setFingerprintEnrollment = useSettingsStore(
    (state) => state.setFingerprintEnrollment
  )
  const support = useFingerprintSupport()
  const [enrolling, setEnrolling] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const requestIdRef = React.useRef(0)
  const mountedRef = React.useRef(true)

  React.useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      requestIdRef.current += 1
    }
  }, [])

  const checked = fingerprintEnabled && fingerprintCredentialId !== null
  const supported = support === "supported"

  const handleCheckedChange = (next: boolean) => {
    setError(null)
    if (!next) {
      requestIdRef.current += 1
      setEnrolling(false)
      setFingerprintEnrollment(null)
      return
    }
    if (!supported || enrolling) return

    const requestId = ++requestIdRef.current
    setEnrolling(true)
    void createFingerprintCredential(USER)
      .then((credentialId) => {
        if (!mountedRef.current || requestId !== requestIdRef.current) {
          return
        }
        setFingerprintEnrollment(credentialId)
      })
      .catch((caught: unknown) => {
        if (!mountedRef.current || requestId !== requestIdRef.current) {
          return
        }
        setFingerprintEnrollment(null)
        setError(
          caught instanceof Error && caught.message
            ? caught.message
            : FINGERPRINT_ENROLL_ERROR_MESSAGE
        )
      })
      .finally(() => {
        if (!mountedRef.current || requestId !== requestIdRef.current) {
          return
        }
        setEnrolling(false)
      })
  }

  return (
    <SettingsSection
      id="fingerprint"
      title="Unlock & security"
      description="Add a fingerprint option to the lock screen alongside your password."
      action={
        <Switch
          checked={checked}
          onCheckedChange={handleCheckedChange}
          disabled={!supported || enrolling}
          aria-label="Fingerprint unlock"
          aria-busy={enrolling || undefined}
        />
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        {checked ? (
          <Badge variant="secondary">Fingerprint enrolled</Badge>
        ) : null}
        {enrolling ? (
          <p role="status" className="text-xs text-muted-foreground">
            Waiting for fingerprint enrollment…
          </p>
        ) : null}
        {support === "checking" ? (
          <p role="status" className="text-xs text-muted-foreground">
            Checking fingerprint support…
          </p>
        ) : null}
      </div>

      {support === "unsupported" ? (
        <Alert>
          <Info aria-hidden="true" />
          <AlertTitle>Fingerprint unlock unavailable</AlertTitle>
          <AlertDescription>{FINGERPRINT_UNSUPPORTED_MESSAGE}</AlertDescription>
        </Alert>
      ) : null}

      {error ? (
        <Alert variant="destructive">
          <CircleAlert aria-hidden="true" />
          <AlertTitle>Fingerprint enrollment failed</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <p className="text-xs text-muted-foreground">
        When enabled, the lock screen shows a fingerprint option alongside
        password unlock. This uses your browser&apos;s WebAuthn platform
        authenticator and is a local desktop simulation, not OS-level
        authentication.
      </p>
    </SettingsSection>
  )
}
