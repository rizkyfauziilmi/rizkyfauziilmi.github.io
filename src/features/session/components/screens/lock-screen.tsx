import * as React from "react"
import { motion } from "motion/react"
import { Eye, EyeOff, Fingerprint, Users } from "lucide-react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError } from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { ShutdownButton } from "@/features/session/components/actions/shutdown-button"
import { useFingerprintSupport } from "@/hooks/use-fingerprint-support"
import { getInitials } from "@/lib/common/initials"
import { cn } from "@/lib/utils"
import { INCORRECT_PASSWORD_MESSAGE } from "@/lib/session/auth"
import { FINGERPRINT_VERIFY_ERROR_MESSAGE } from "@/lib/session/fingerprint"
import { getDeviceName, type SessionUser } from "@/lib/session/profile"
import { useSessionStore } from "@/store/session"
import { useSettingsStore } from "@/store/settings"

type LockScreenProps = {
  user: SessionUser
}

function errorMessage(caught: unknown, fallback: string) {
  return caught instanceof Error && caught.message ? caught.message : fallback
}

function LockIdentity({
  user,
  deviceName,
}: {
  user: SessionUser
  deviceName: string
}) {
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <Avatar className="size-32 shadow-2xl ring-4 ring-foreground/15 sm:size-36">
        <AvatarImage src={user.avatarUrl} alt={user.name} />
        <AvatarFallback className="text-4xl font-medium">
          {getInitials(user.name)}
        </AvatarFallback>
      </Avatar>
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {user.name}
        </h1>
        <p className="text-sm text-muted-foreground">{user.role}</p>
        <p className="text-xs text-muted-foreground">{deviceName}</p>
      </div>
    </div>
  )
}

/**
 * Lock screen that delegates unlock verification to the session store using
 * either the entered password or the enrolled platform fingerprint.
 */
export function LockScreen({ user }: LockScreenProps) {
  const unlock = useSessionStore((state) => state.unlock)
  const chooseUser = useSessionStore((state) => state.chooseUser)
  const fingerprintEnabled = useSettingsStore(
    (state) => state.fingerprintEnabled
  )
  const fingerprintCredentialId = useSettingsStore(
    (state) => state.fingerprintCredentialId
  )
  const fingerprintSupport = useFingerprintSupport()
  const [password, setPassword] = React.useState("")
  const [showPassword, setShowPassword] = React.useState(false)
  const [passwordError, setPasswordError] = React.useState<string | null>(null)
  const [fingerprintError, setFingerprintError] = React.useState<string | null>(
    null
  )
  const [verifyingFingerprint, setVerifyingFingerprint] = React.useState(false)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const mountedRef = React.useRef(true)
  const attemptRef = React.useRef<AbortController | null>(null)

  React.useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      attemptRef.current?.abort()
    }
  }, [])

  React.useEffect(() => {
    inputRef.current?.focus()
  }, [user.id])

  const fingerprintReady =
    fingerprintEnabled &&
    fingerprintCredentialId !== null &&
    fingerprintSupport === "supported"

  const startAttempt = () => {
    attemptRef.current?.abort()
    const attempt = new AbortController()
    attemptRef.current = attempt
    return attempt.signal
  }

  const tryUnlock = async () => {
    setFingerprintError(null)
    setPasswordError(null)
    try {
      await unlock({ method: "password", password }, startAttempt())
    } catch (caught: unknown) {
      if (!mountedRef.current) return
      setPasswordError(errorMessage(caught, INCORRECT_PASSWORD_MESSAGE))
    }
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void tryUnlock()
  }

  const handleFingerprintUnlock = async () => {
    if (!fingerprintReady || verifyingFingerprint) return
    setPasswordError(null)
    setFingerprintError(null)
    setVerifyingFingerprint(true)
    try {
      await unlock({ method: "fingerprint" }, startAttempt())
    } catch (caught: unknown) {
      if (!mountedRef.current) return
      setVerifyingFingerprint(false)
      setFingerprintError(
        errorMessage(caught, FINGERPRINT_VERIFY_ERROR_MESSAGE)
      )
    }
  }

  const hasError = passwordError !== null || fingerprintError !== null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Lock screen"
      className="fixed inset-0 isolate z-[100] flex items-center justify-center overflow-hidden bg-background/30 px-6 text-foreground backdrop-blur-3xl backdrop-saturate-150"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,color-mix(in_oklab,var(--color-foreground)_8%,transparent),transparent_60%)]"
      />
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        className="relative flex w-full max-w-sm flex-col items-center gap-7"
      >
        <LockIdentity user={user} deviceName={getDeviceName()} />

        <form onSubmit={handleSubmit} className="w-full">
          <Field data-invalid={hasError || undefined}>
            <InputGroup variant="glass">
              <InputGroupAddon
                aria-hidden="true"
                className={cn(
                  "shrink-0",
                  fingerprintReady ? "w-[4.75rem]" : "w-[2.75rem]"
                )}
              />
              <InputGroupInput
                ref={inputRef}
                type={showPassword ? "text" : "password"}
                name="password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value)
                  setPasswordError(null)
                  setFingerprintError(null)
                }}
                placeholder="Password"
                aria-label="Password"
                aria-invalid={hasError || undefined}
                autoComplete="current-password"
                onKeyDown={(event) => {
                  if (event.key !== "Enter") return
                  event.preventDefault()
                  void tryUnlock()
                }}
              />
              <InputGroupAddon
                align="inline-end"
                className="shrink-0 gap-0 pr-3 has-[>button]:mr-0"
              >
                <InputGroupButton
                  type="button"
                  variant="glass"
                  size="icon-sm"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  {showPassword ? <EyeOff /> : <Eye />}
                </InputGroupButton>
                {fingerprintReady ? (
                  <InputGroupButton
                    type="button"
                    variant="glass"
                    size="icon-sm"
                    disabled={verifyingFingerprint}
                    aria-label="Unlock with fingerprint"
                    title="Unlock with fingerprint"
                    aria-busy={verifyingFingerprint || undefined}
                    onClick={() => void handleFingerprintUnlock()}
                  >
                    <Fingerprint />
                  </InputGroupButton>
                ) : null}
              </InputGroupAddon>
            </InputGroup>
            {passwordError ? (
              <FieldError className="mt-2 text-center text-xs">
                {passwordError}
              </FieldError>
            ) : null}
            {fingerprintError ? (
              <FieldError className="mt-2 text-center text-xs">
                {fingerprintError}
              </FieldError>
            ) : null}
            <FieldDescription className="mt-3 text-center text-xs last:mt-3">
              Enter your password to unlock the desktop.
            </FieldDescription>
          </Field>
        </form>

        <div className="flex flex-col items-center gap-4">
          {fingerprintReady ? (
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <Fingerprint aria-hidden="true" className="size-3.5" />
              Use fingerprint or enter your password
            </p>
          ) : null}
          <Button type="button" variant="glass" size="sm" onClick={chooseUser}>
            <Users />
            Choose user
          </Button>
        </div>
      </motion.div>
      <ShutdownButton />
    </div>
  )
}
