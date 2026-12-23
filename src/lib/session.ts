import { USER, USERS, type SessionUser } from "@/lib/profile"

export const AUTO_LOCK_MS = 15 * 60 * 1000

const AUTO_LOCK_ACTIVITY_KEY = "auto-lock-activity"

export function getUser(userId: string): SessionUser {
  return USERS.find((user) => user.id === userId) ?? USER
}

export function isAutoLockExpired(
  lastActivity: number,
  now: number,
  timeout = AUTO_LOCK_MS
) {
  return now - lastActivity >= timeout
}

export function resolveAutoLockStart(
  stored: number | null,
  now: number,
  resumedFromCaffeine: boolean
) {
  if (resumedFromCaffeine) return now
  return stored !== null && stored <= now ? stored : now
}

async function sha256Hex(value: string) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value)
  )
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("")
}

export async function isLockScreenPassword(
  value: string,
  passwordHash: string = USER.lockScreen.passwordHash
) {
  const normalizedHash = passwordHash.trim().toLowerCase()
  if (!/^[0-9a-f]{64}$/.test(normalizedHash) || !globalThis.crypto?.subtle) {
    return false
  }
  return (await sha256Hex(value)) === normalizedHash
}

export function readLastActivity(): number | null {
  if (typeof window === "undefined") return null
  const raw = window.localStorage.getItem(AUTO_LOCK_ACTIVITY_KEY)
  if (raw === null) return null
  const value = Number(raw)
  return Number.isFinite(value) && value > 0 ? value : null
}

export function writeLastActivity(at: number) {
  if (typeof window === "undefined") return
  window.localStorage.setItem(AUTO_LOCK_ACTIVITY_KEY, String(at))
}

export function shutdownSite() {
  if (typeof window === "undefined") return

  window.close()
  window.setTimeout(() => {
    if (!window.closed) {
      window.location.replace("about:blank")
    }
  }, 100)
}
