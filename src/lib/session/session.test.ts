import {
  AUTO_LOCK_MINUTES_OPTIONS,
  DEFAULT_AUTO_LOCK_MINUTES,
  autoLockTimeoutMs,
  isAutoLockExpired,
  isLockScreenPassword,
  normalizeAutoLockMinutes,
  readLastActivity,
  resolveAutoLockStart,
  writeLastActivity,
} from "@/lib/session/session"

describe("session helpers", () => {
  it("exposes 5, 15, 30, and 60 minute auto-lock durations with a 15 minute default", () => {
    expect(AUTO_LOCK_MINUTES_OPTIONS).toEqual([5, 15, 30, 60])
    expect(DEFAULT_AUTO_LOCK_MINUTES).toBe(15)
    expect(autoLockTimeoutMs(5)).toBe(5 * 60 * 1000)
    expect(autoLockTimeoutMs(15)).toBe(15 * 60 * 1000)
    expect(autoLockTimeoutMs(60)).toBe(60 * 60 * 1000)
  })

  it("normalizes persisted auto-lock durations to supported options", () => {
    expect(normalizeAutoLockMinutes(5)).toBe(5)
    expect(normalizeAutoLockMinutes(15)).toBe(15)
    expect(normalizeAutoLockMinutes(30)).toBe(30)
    expect(normalizeAutoLockMinutes(60)).toBe(60)
    expect(normalizeAutoLockMinutes(10)).toBe(15)
    expect(normalizeAutoLockMinutes("15")).toBe(15)
    expect(normalizeAutoLockMinutes(null)).toBe(15)
    expect(normalizeAutoLockMinutes(undefined)).toBe(15)
  })

  it("expires only at or after the timeout boundary", () => {
    const timeout = autoLockTimeoutMs(DEFAULT_AUTO_LOCK_MINUTES)
    expect(isAutoLockExpired(1000, 1000 + timeout - 1)).toBe(false)
    expect(isAutoLockExpired(1000, 1000 + timeout)).toBe(true)

    const shortTimeout = autoLockTimeoutMs(5)
    expect(isAutoLockExpired(1000, 1000 + shortTimeout - 1, shortTimeout)).toBe(
      false
    )
    expect(isAutoLockExpired(1000, 1000 + shortTimeout, shortTimeout)).toBe(
      true
    )
  })

  it("resumes auto-lock from now after caffeine is disabled", () => {
    expect(resolveAutoLockStart(1000, 5000, false)).toBe(1000)
    expect(resolveAutoLockStart(6000, 5000, false)).toBe(5000)
    expect(resolveAutoLockStart(null, 5000, false)).toBe(5000)
    expect(resolveAutoLockStart(1000, 5000, true)).toBe(5000)
  })

  it("checks the lock screen password against the configured SHA-256 hash", async () => {
    expect(await isLockScreenPassword("rizky0806")).toBe(true)
    expect(await isLockScreenPassword("rizky0806 ")).toBe(false)
    expect(await isLockScreenPassword("")).toBe(false)
    expect(
      await isLockScreenPassword("rizky0806", "REPLACE_WITH_YOUR_SHA256_HASH")
    ).toBe(false)
  })

  it("persists and reads last activity in localStorage", () => {
    const values = new Map<string, string>()
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
        removeItem: (key: string) => values.delete(key),
      },
    })

    try {
      expect(readLastActivity()).toBeNull()
      writeLastActivity(1234)
      expect(readLastActivity()).toBe(1234)
      values.set("auto-lock-activity", "not-a-number")
      expect(readLastActivity()).toBeNull()
      values.set("auto-lock-activity", "0")
      expect(readLastActivity()).toBeNull()
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

describe("session helpers beyond persistence", () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it("resolves known users and falls back to the primary profile", async () => {
    const { getUser } = await import("@/lib/session/session")
    const { USER, USERS } = await import("@/lib/session/profile")

    expect(getUser(USERS[0].id)).toBe(USER)
    expect(getUser("unknown-user")).toBe(USER)
  })

  it("ignores stored values without a window", async () => {
    vi.stubGlobal("window", undefined)
    const { readLastActivity, writeLastActivity, shutdownSite } =
      await import("@/lib/session/session")

    expect(readLastActivity()).toBeNull()
    expect(() => writeLastActivity(42)).not.toThrow()
    expect(() => shutdownSite()).not.toThrow()
  })

  it("closes the window without falling back when already closed", async () => {
    vi.useFakeTimers()
    const close = vi.fn()
    const replace = vi.fn()
    vi.stubGlobal("window", {
      close,
      closed: true,
      location: { replace },
      setTimeout: (callback: () => void, delay: number) =>
        setTimeout(callback, delay),
    })
    const { shutdownSite } = await import("@/lib/session/session")

    shutdownSite()
    expect(close).toHaveBeenCalled()
    vi.advanceTimersByTime(100)
    expect(replace).not.toHaveBeenCalled()
  })

  it("falls back to about:blank when the tab cannot close", async () => {
    vi.useFakeTimers()
    const close = vi.fn()
    const replace = vi.fn()
    vi.stubGlobal("window", {
      close,
      closed: false,
      location: { replace },
      setTimeout: (callback: () => void, delay: number) =>
        setTimeout(callback, delay),
    })
    const { shutdownSite } = await import("@/lib/session/session")

    shutdownSite()
    expect(close).toHaveBeenCalled()
    vi.advanceTimersByTime(99)
    expect(replace).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(replace).toHaveBeenCalledWith("about:blank")
  })
})
