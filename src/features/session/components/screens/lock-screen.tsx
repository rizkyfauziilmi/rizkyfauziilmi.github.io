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
import { getInitials } from "@/lib/common/initials"
import { getDeviceName, type SessionUser } from "@/lib/session/profile"
import { isLockScreenPassword } from "@/lib/session/session"
import { useSessionStore } from "@/store/session"
import { useSettingsStore } from "@/store/settings"

type LockScreenProps = {
  user: SessionUser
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
 * Lock screen with SHA-256 password verification, visibility toggle, hints,
 * and fingerprint-status messaging. Focuses the password input on open.
 */
export function LockScreen({ user }: LockScreenProps) {
  const unlock = useSessionStore((state) => state.unlock)
  const chooseUser = useSessionStore((state) => state.chooseUser)
  const fingerprintEnabled = useSettingsStore(
    (state) => state.fingerprintEnabled
  )
  const [password, setPassword] = React.useState("")
  const [showPassword, setShowPassword] = React.useState(false)
  const [error, setError] = React.useState(false)
  const inputRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    inputRef.current?.focus()
  }, [user.id])

  const tryUnlock = async () => {
    const valid = await isLockScreenPassword(
      password,
      user.lockScreen.passwordHash
    )
    if (!valid) {
      setError(true)
      return
    }
    unlock()
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void tryUnlock()
  }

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
          <Field data-invalid={error || undefined}>
            <InputGroup variant="glass">
              <InputGroupAddon
                aria-hidden="true"
                className="w-[4.75rem] shrink-0"
              />
              <InputGroupInput
                ref={inputRef}
                type={showPassword ? "text" : "password"}
                name="password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value)
                  setError(false)
                }}
                placeholder="Password"
                aria-label="Password"
                aria-invalid={error || undefined}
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
                <InputGroupButton
                  type="submit"
                  variant="glass"
                  size="icon-sm"
                  disabled={!fingerprintEnabled}
                  aria-label={
                    fingerprintEnabled
                      ? "Unlock with fingerprint"
                      : "Fingerprint not active yet"
                  }
                  title={
                    fingerprintEnabled
                      ? undefined
                      : "Fingerprint not active yet"
                  }
                >
                  <Fingerprint />
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
            {error ? (
              <FieldError className="mt-2 text-center text-xs">
                Incorrect password
              </FieldError>
            ) : null}
            <FieldDescription className="mt-3 text-center text-xs last:mt-3">
              {`Hint: ${user.lockScreen.hint}`}
            </FieldDescription>
          </Field>
        </form>

        <div className="flex flex-col items-center gap-4">
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <Fingerprint className="size-3.5" />
            {fingerprintEnabled
              ? "Touch sensor or press Enter"
              : "Fingerprint not active yet — press Enter to unlock"}
          </p>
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
