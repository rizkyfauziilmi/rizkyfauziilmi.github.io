import { describe, expect, it, vi } from "vitest"

import {
  AUTO_LOCK_MS,
  getDeviceName,
  isAutoLockExpired,
  isLockScreenPassword,
  readLastActivity,
  resolveAutoLockStart,
  writeLastActivity,
} from "@/lib/session"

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

  it("checks the lock screen password", () => {
    expect(isLockScreenPassword("rizky0806")).toBe(true)
    expect(isLockScreenPassword("rizky0806 ")).toBe(false)
    expect(isLockScreenPassword("")).toBe(false)
  })

  it("falls back to a generic device name without browser APIs", () => {
    expect(getDeviceName()).toBe("Web device")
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
