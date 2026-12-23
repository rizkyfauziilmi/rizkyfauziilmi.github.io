export const AUTO_LOCK_MS = 15 * 60 * 1000

export const USER = {
  id: "rizky-fauzi-ilmi",
  name: "Rizky Fauzi Ilmi",
  avatarUrl: "https://avatars.githubusercontent.com/u/104153142?v=4",
  initials: "RF",
} as const

export const USERS = [USER] as const

export type SessionUser = typeof USER

type NavigatorUAData = {
  platform?: string
}

function normalizePlatform(platform: string, userAgent: string) {
  const value = platform.toLowerCase()

  if (value.includes("win")) return "Windows"
  if (value.includes("mac")) return "macOS"
  if (
    value.includes("iphone") ||
    value.includes("ipad") ||
    value.includes("ipod")
  )
    return "iOS"
  if (value.includes("android")) return "Android"
  if (value.includes("chrome os") || value.includes("cros")) return "ChromeOS"
  if (value.includes("linux")) {
    return /android/i.test(userAgent) ? "Android" : "Linux"
  }

  if (/windows/i.test(userAgent)) return "Windows"
  if (/mac os x|macintosh/i.test(userAgent)) return "macOS"
  if (/android/i.test(userAgent)) return "Android"
  if (/iphone|ipad|ipod/i.test(userAgent)) return "iOS"
  if (/chrome os|cros/i.test(userAgent)) return "ChromeOS"
  if (/linux/i.test(userAgent)) return "Linux"

  return null
}

export function getDeviceName(): string {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return "Web device"
  }

  const nav = navigator as Navigator & { userAgentData?: NavigatorUAData }
  const platform = nav.userAgentData?.platform || nav.platform || ""
  return normalizePlatform(platform, nav.userAgent) ?? "Web device"
}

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

export function shutdownSite() {
  if (typeof window === "undefined") return

  window.close()
  window.setTimeout(() => {
    if (!window.closed) {
      window.location.replace("about:blank")
    }
  }, 100)
}
