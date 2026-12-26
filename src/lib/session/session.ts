import { isPasswordHash } from "@/lib/session/password"
import { USER, USERS, type SessionUser } from "@/lib/session/profile"

/** Idle durations available for automatic desktop locking, in minutes. */
export const AUTO_LOCK_MINUTES_OPTIONS = [5, 15, 30, 60] as const

/** Supported auto-lock durations in minutes. */
export type AutoLockMinutes = (typeof AUTO_LOCK_MINUTES_OPTIONS)[number]

/** Default idle duration before the desktop locks automatically (15 minutes). */
export const DEFAULT_AUTO_LOCK_MINUTES: AutoLockMinutes = 15

/** Converts an auto-lock duration in minutes to milliseconds. */
export function autoLockTimeoutMs(minutes: AutoLockMinutes) {
  return minutes * 60_000
}

/** Validates a persisted duration, falling back to the default when unsupported. */
export function normalizeAutoLockMinutes(value: unknown): AutoLockMinutes {
  return AUTO_LOCK_MINUTES_OPTIONS.includes(value as AutoLockMinutes)
    ? (value as AutoLockMinutes)
    : DEFAULT_AUTO_LOCK_MINUTES
}

const DEFAULT_AUTO_LOCK_TIMEOUT_MS = autoLockTimeoutMs(
  DEFAULT_AUTO_LOCK_MINUTES
)

const AUTO_LOCK_ACTIVITY_KEY = "auto-lock-activity"

/** Resolves a known session user, falling back to the primary profile. */
export function getUser(userId: string): SessionUser {
  return USERS.find((user) => user.id === userId) ?? USER
}

/** Reports whether the idle timeout has elapsed since the last activity. */
export function isAutoLockExpired(
  lastActivity: number,
  now: number,
  timeout = DEFAULT_AUTO_LOCK_TIMEOUT_MS
) {
  return now - lastActivity >= timeout
}

/**
 * Chooses the timestamp used to measure idle time.
 * Resuming from caffeine resets the clock; future or missing stored values fall back to `now`.
 */
export function resolveAutoLockStart(
  stored: number | null,
  now: number,
  resumedFromCaffeine: boolean
) {
  if (resumedFromCaffeine) return now
  return stored !== null && stored <= now ? stored : now
}

/** Verifies the lock screen password against the active user's hash. */
export async function isLockScreenPassword(
  value: string,
  passwordHash: string = USER.lockScreen.passwordHash
) {
  return isPasswordHash(value, passwordHash)
}

/** Reads the persisted last-activity timestamp, ignoring invalid values. */
export function readLastActivity(): number | null {
  if (typeof window === "undefined") return null
  const raw = window.localStorage.getItem(AUTO_LOCK_ACTIVITY_KEY)
  if (raw === null) return null
  const value = Number(raw)
  return Number.isFinite(value) && value > 0 ? value : null
}

/** Persists the last-activity timestamp used by auto-lock. */
export function writeLastActivity(at: number) {
  if (typeof window === "undefined") return
  window.localStorage.setItem(AUTO_LOCK_ACTIVITY_KEY, String(at))
}

/**
 * Attempts to close the tab; browsers that block `window.close()` fall back to
 * navigating to `about:blank` shortly after.
 */
export function shutdownSite() {
  if (typeof window === "undefined") return

  window.close()
  window.setTimeout(() => {
    if (!window.closed) {
      window.location.replace("about:blank")
    }
  }, 100)
}
