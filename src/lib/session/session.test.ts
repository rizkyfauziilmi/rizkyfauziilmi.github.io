import {
  AUTO_LOCK_MS,
  isAutoLockExpired,
  isLockScreenPassword,
  readLastActivity,
  resolveAutoLockStart,
  writeLastActivity,
} from "@/lib/session/session"

describe("session helpers", () => {
  it("uses a 15 minute auto-lock timeout", () => {
    expect(AUTO_LOCK_MS).toBe(15 * 60 * 1000)
  })

  it("expires only at or after the timeout boundary", () => {
    expect(isAutoLockExpired(1000, 1000 + AUTO_LOCK_MS - 1)).toBe(false)
    expect(isAutoLockExpired(1000, 1000 + AUTO_LOCK_MS)).toBe(true)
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
