import { describe, expect, it } from "vitest"

import { AUTO_LOCK_MS, getDeviceName, isAutoLockExpired } from "@/lib/session"

describe("session helpers", () => {
  it("uses a 15 minute auto-lock timeout", () => {
    expect(AUTO_LOCK_MS).toBe(15 * 60 * 1000)
  })

  it("expires only at or after the timeout boundary", () => {
    expect(isAutoLockExpired(1000, 1000 + AUTO_LOCK_MS - 1)).toBe(false)
    expect(isAutoLockExpired(1000, 1000 + AUTO_LOCK_MS)).toBe(true)
  })

  it("falls back to a generic device name without browser APIs", () => {
    expect(getDeviceName()).toBe("Web device")
  })
})
