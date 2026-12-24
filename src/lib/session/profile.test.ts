import { afterEach, describe, expect, it, vi } from "vitest"

async function loadProfile() {
  vi.resetModules()
  return import("@/lib/session/profile")
}

describe("profile machine detection", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetModules()
  })

  it("falls back to made-up values without browser APIs", async () => {
    vi.stubGlobal("window", undefined)
    vi.stubGlobal("navigator", undefined)
    const { MACHINE, getDeviceName } = await loadProfile()

    expect(getDeviceName()).toBe("Web device")
    expect(MACHINE.codename).toBe("Web device")
    expect(MACHINE.kernel).toBe("kyra-kernel 1.0")
    expect(MACHINE.architecture).toBe("x86_64")
  })

  it("detects Windows kernel and x64 architecture from browser hints", async () => {
    vi.stubGlobal("window", {})
    vi.stubGlobal("navigator", {
      userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
      platform: "Win32",
      userAgentData: { platform: "Windows" },
    })
    const { MACHINE, getDeviceName } = await loadProfile()

    expect(getDeviceName()).toBe("Windows")
    expect(MACHINE.codename).toBe("Windows")
    expect(MACHINE.kernel).toBe("Windows NT")
    expect(MACHINE.architecture).toBe("x86_64")
  })

  it("detects Linux kernel and arm64 architecture from browser hints", async () => {
    vi.stubGlobal("window", {})
    vi.stubGlobal("navigator", {
      userAgent: "Mozilla/5.0 (X11; Linux aarch64)",
      platform: "Linux aarch64",
      userAgentData: { platform: "Linux" },
    })
    const { MACHINE, getDeviceName } = await loadProfile()

    expect(getDeviceName()).toBe("Linux")
    expect(MACHINE.codename).toBe("Linux")
    expect(MACHINE.kernel).toBe("Linux")
    expect(MACHINE.architecture).toBe("arm64")
  })
})
