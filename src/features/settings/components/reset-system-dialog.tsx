import * as React from "react"
import {
  CircleAlert,
  Eye,
  EyeOff,
  Fingerprint,
  TriangleAlert,
} from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldError,
  FieldLabel,
  FieldSeparator,
} from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { useSiteReset } from "@/features/settings/hooks/use-site-reset"
import { useFingerprintSupport } from "@/hooks/use-fingerprint-support"
import { INCORRECT_PASSWORD_MESSAGE } from "@/lib/session/auth"
import { FINGERPRINT_VERIFY_ERROR_MESSAGE } from "@/lib/session/fingerprint"
import { useSettingsStore } from "@/store/settings"

type ResetSystemDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

type VerificationMethod = "password" | "fingerprint" | null

function errorMessage(caught: unknown, fallback: string) {
  return caught instanceof Error && caught.message ? caught.message : fallback
}

/**
 * Password/fingerprint-confirmed dialog that clears all site data and reloads.
 * Identity verification runs inside `resetSite` rather than in this component.
 */
export function ResetSystemDialog({
  open,
  onOpenChange,
}: ResetSystemDialogProps) {
  const fingerprintEnabled = useSettingsStore(
    (state) => state.fingerprintEnabled
  )
  const fingerprintCredentialId = useSettingsStore(
    (state) => state.fingerprintCredentialId
  )
  const support = useFingerprintSupport()
  const { resetSite, resetting, error, clearError } = useSiteReset()
  const [password, setPassword] = React.useState("")
  const [showPassword, setShowPassword] = React.useState(false)
  const [passwordError, setPasswordError] = React.useState<string | null>(null)
  const [fingerprintError, setFingerprintError] = React.useState<string | null>(
    null
  )
  const [verifying, setVerifying] = React.useState<VerificationMethod>(null)
  const mountedRef = React.useRef(true)
  const attemptRef = React.useRef<AbortController | null>(null)

  const fingerprintCredential =
    fingerprintEnabled && support === "supported"
      ? fingerprintCredentialId
      : null
  const busy = verifying !== null || resetting

  React.useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      attemptRef.current?.abort()
    }
  }, [])

  const startAttempt = () => {
    attemptRef.current = new AbortController()
    return attemptRef.current.signal
  }

  const handleOpenChange = (nextOpen: boolean) => {
    if (busy) return
    setPassword("")
    setShowPassword(false)
    setPasswordError(null)
    setFingerprintError(null)
    setVerifying(null)
    clearError()
    onOpenChange(nextOpen)
  }

  const handlePasswordReset = async () => {
    if (busy || password.length === 0) return
    setPasswordError(null)
    setFingerprintError(null)
    clearError()
    setVerifying("password")

    try {
      await resetSite({ method: "password", password }, startAttempt())
    } catch (caught: unknown) {
      if (!mountedRef.current) return
      setPasswordError(errorMessage(caught, INCORRECT_PASSWORD_MESSAGE))
    } finally {
      if (mountedRef.current) setVerifying(null)
    }
  }

  const handleFingerprintReset = async () => {
    if (busy || fingerprintCredential === null) return
    setPasswordError(null)
    setFingerprintError(null)
    clearError()
    setVerifying("fingerprint")

    try {
      await resetSite({ method: "fingerprint" }, startAttempt())
    } catch (caught: unknown) {
      if (!mountedRef.current) return
      setFingerprintError(
        errorMessage(caught, FINGERPRINT_VERIFY_ERROR_MESSAGE)
      )
    } finally {
      if (mountedRef.current) setVerifying(null)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia>
            <TriangleAlert aria-hidden="true" />
          </AlertDialogMedia>
          <AlertDialogTitle>Reset all data?</AlertDialogTitle>
          <AlertDialogDescription>
            This permanently erases all data stored by this site, including
            settings, uploaded wallpapers, app data, windows, and session state,
            then reloads to first-visit onboarding.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            void handlePasswordReset()
          }}
          className="flex flex-col gap-4"
        >
          <Field data-invalid={passwordError !== null || undefined}>
            <FieldLabel htmlFor="reset-password">Password</FieldLabel>
            <InputGroup>
              <InputGroupInput
                id="reset-password"
                type={showPassword ? "text" : "password"}
                name="reset-password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value)
                  setPasswordError(null)
                  setFingerprintError(null)
                  clearError()
                }}
                placeholder="Enter your password"
                autoComplete="current-password"
                autoFocus
                disabled={busy}
                aria-invalid={passwordError !== null || undefined}
                aria-describedby={
                  passwordError ? "reset-password-error" : undefined
                }
              />
              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  type="button"
                  size="icon-sm"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  disabled={busy}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  {showPassword ? <EyeOff /> : <Eye />}
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
            {passwordError ? (
              <FieldError id="reset-password-error">{passwordError}</FieldError>
            ) : null}
          </Field>

          {fingerprintCredential !== null ? (
            <>
              <FieldSeparator>or</FieldSeparator>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                aria-busy={verifying === "fingerprint" || undefined}
                onClick={() => void handleFingerprintReset()}
              >
                <Fingerprint aria-hidden="true" />
                {verifying === "fingerprint"
                  ? "Verifying fingerprint…"
                  : "Reset with fingerprint"}
              </Button>
              {fingerprintError ? (
                <FieldError>{fingerprintError}</FieldError>
              ) : null}
            </>
          ) : null}

          {error ? (
            <Alert variant="destructive">
              <CircleAlert aria-hidden="true" />
              <AlertTitle>Reset failed</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              type="submit"
              variant="destructive"
              disabled={busy || password.length === 0}
              aria-busy={resetting || undefined}
            >
              {resetting
                ? "Resetting…"
                : verifying === "password"
                  ? "Verifying…"
                  : "Reset everything"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  )
}
