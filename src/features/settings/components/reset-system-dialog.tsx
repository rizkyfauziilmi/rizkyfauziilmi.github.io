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
import {
  FINGERPRINT_VERIFY_ERROR_MESSAGE,
  verifyFingerprintCredential,
} from "@/lib/session/fingerprint"
import { USER } from "@/lib/session/profile"
import { isLockScreenPassword } from "@/lib/session/session"
import { useSettingsStore } from "@/store/settings"

type ResetSystemDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

type VerificationMethod = "password" | "fingerprint" | null

/** Password/fingerprint-confirmed dialog that clears all site data and reloads. */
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
  const [passwordError, setPasswordError] = React.useState(false)
  const [fingerprintError, setFingerprintError] = React.useState<string | null>(
    null
  )
  const [verifying, setVerifying] = React.useState<VerificationMethod>(null)
  const mountedRef = React.useRef(true)

  const fingerprintCredential =
    fingerprintEnabled && support === "supported"
      ? fingerprintCredentialId
      : null
  const busy = verifying !== null || resetting

  React.useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const handleOpenChange = (nextOpen: boolean) => {
    if (busy) return
    setPassword("")
    setShowPassword(false)
    setPasswordError(false)
    setFingerprintError(null)
    setVerifying(null)
    clearError()
    onOpenChange(nextOpen)
  }

  const handlePasswordReset = async () => {
    if (busy || password.length === 0) return
    setPasswordError(false)
    setFingerprintError(null)
    clearError()
    setVerifying("password")

    const valid = await isLockScreenPassword(
      password,
      USER.lockScreen.passwordHash
    )
    if (!mountedRef.current) return
    if (!valid) {
      setVerifying(null)
      setPasswordError(true)
      return
    }

    await resetSite()
    if (mountedRef.current) setVerifying(null)
  }

  const handleFingerprintReset = async (credentialId: string) => {
    if (busy) return
    setPasswordError(false)
    setFingerprintError(null)
    clearError()
    setVerifying("fingerprint")

    try {
      await verifyFingerprintCredential(credentialId)
    } catch (caught: unknown) {
      if (!mountedRef.current) return
      setVerifying(null)
      setFingerprintError(
        caught instanceof Error && caught.message
          ? caught.message
          : FINGERPRINT_VERIFY_ERROR_MESSAGE
      )
      return
    }

    if (!mountedRef.current) return
    await resetSite()
    if (mountedRef.current) setVerifying(null)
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
            then reloads to the first-visit lock screen.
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
          <Field data-invalid={passwordError || undefined}>
            <FieldLabel htmlFor="reset-password">Password</FieldLabel>
            <InputGroup>
              <InputGroupInput
                id="reset-password"
                type={showPassword ? "text" : "password"}
                name="reset-password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value)
                  setPasswordError(false)
                  setFingerprintError(null)
                  clearError()
                }}
                placeholder="Enter your password"
                autoComplete="current-password"
                autoFocus
                disabled={busy}
                aria-invalid={passwordError || undefined}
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
              <FieldError id="reset-password-error">
                Incorrect password
              </FieldError>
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
                onClick={() =>
                  void handleFingerprintReset(fingerprintCredential)
                }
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
