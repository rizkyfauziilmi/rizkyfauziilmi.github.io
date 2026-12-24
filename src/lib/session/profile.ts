type NavigatorUAData = {
  platform?: string
}

type BrowserNavigator = Navigator & {
  userAgentData?: NavigatorUAData
}

const MACHINE_HOSTNAME = "kyra"
const FALLBACK_KERNEL = "kyra-kernel 1.0"
const FALLBACK_ARCHITECTURE = "x86_64"

function getBrowserNavigator(): BrowserNavigator | null {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return null
  }
  return navigator as BrowserNavigator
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

/** Maps the browser platform to a friendly OS name, or `"Web device"` when unknown. */
export function getDeviceName(): string {
  const nav = getBrowserNavigator()
  if (!nav) {
    return "Web device"
  }

  const platform = nav.userAgentData?.platform || nav.platform || ""
  return normalizePlatform(platform, nav.userAgent) ?? "Web device"
}

function detectKernel(platform: string | null) {
  if (platform === "Windows") return "Windows NT"
  if (platform === "macOS" || platform === "iOS") return "Darwin"
  if (
    platform === "Linux" ||
    platform === "Android" ||
    platform === "ChromeOS"
  ) {
    return "Linux"
  }
  return FALLBACK_KERNEL
}

function detectArchitecture(nav: BrowserNavigator, platform: string | null) {
  const hints = `${nav.platform ?? ""} ${nav.userAgent ?? ""}`.toLowerCase()

  if (/arm64|aarch64|armv8/.test(hints)) return "arm64"
  if (/x86_64|x64|win64|wow64|amd64|intel/.test(hints)) return "x86_64"
  if (/i[3-6]86|\bx86\b/.test(hints)) return "x86"
  if (/\barm\b|armv[67]/.test(hints)) return "arm"
  if (platform === "iOS" || platform === "Android") return "arm64"
  return FALLBACK_ARCHITECTURE
}

function detectMachine() {
  const nav = getBrowserNavigator()
  if (!nav) {
    return { kernel: FALLBACK_KERNEL, architecture: FALLBACK_ARCHITECTURE }
  }

  const platform = normalizePlatform(
    nav.userAgentData?.platform || nav.platform || "",
    nav.userAgent
  )
  return {
    kernel: detectKernel(platform),
    architecture: detectArchitecture(nav, platform),
  }
}

/** Primary portfolio profile and lock screen credentials. */
export const USER = {
  id: "rizky-fauzi-ilmi",
  username: "rizkyfauziilmi",
  name: "Rizky Fauzi Ilmi",
  displayName: "Rizky",
  role: "Full-Stack Developer",
  avatarUrl: "https://avatars.githubusercontent.com/u/104153142?v=4",
  lockScreen: {
    passwordHash:
      "bd5da0062bd03ed3d2b9a87daa05d2a034fc564314280c2feb7ce5dcd91574c0",
    hint: "Type 'rizky' followed by 0806 (June 8)",
  },
} as const

/** Selectable users shown on the logout screen. */
export const USERS = [USER] as const

export type SessionUser = typeof USER

const MACHINE_INFO = detectMachine()

/** Simulated machine identity used by the session UI and terminal. */
export const MACHINE = {
  hostname: MACHINE_HOSTNAME,
  osName: "KyraOS",
  osVersion: "1.0.0 LTS",
  codename: getDeviceName(),
  kernel: MACHINE_INFO.kernel,
  architecture: MACHINE_INFO.architecture,
  shell: {
    name: "rsh",
    version: "1.0.0",
    prompt: `${USER.username}@${MACHINE_HOSTNAME}:~$`,
  },
  paths: {
    home: `/home/${USER.username}`,
  },
} as const
