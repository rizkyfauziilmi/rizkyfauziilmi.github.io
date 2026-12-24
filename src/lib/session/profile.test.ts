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

describe("profile platform normalization branches", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetModules()
  })

  async function loadWithNavigator(nav: Record<string, unknown>) {
    vi.stubGlobal("window", {})
    vi.stubGlobal("navigator", {
      userAgent: "",
      platform: "",
      ...nav,
    })
    return loadProfile()
  }

  it.each([
    ["MacIntel", "", "macOS", "Darwin"],
    ["iPhone", "Mozilla/5.0 (iPhone)", "iOS", "Darwin"],
    ["iPad", "", "iOS", "Darwin"],
    ["Linux", "Mozilla/5.0 (Linux; Android 14)", "Android", "Linux"],
    ["Linux", "", "Linux", "Linux"],
    ["Chromebook", "CrOS", "ChromeOS", "Linux"],
    ["", "Mozilla/5.0 (Windows NT 10.0)", "Windows", "Windows NT"],
    ["", "Mozilla/5.0 (Macintosh; Intel Mac OS X)", "macOS", "Darwin"],
    ["Unknown", "Mozilla/5.0 (Android 14)", "Android", "Linux"],
    ["Unknown", "Mozilla/5.0 (iPad)", "iOS", "Darwin"],
    ["Unknown", "Mozilla/5.0 (X11; CrOS x86_64)", "ChromeOS", "Linux"],
    ["Unknown", "Mozilla/5.0 (X11; Linux i686)", "Linux", "Linux"],
  ])(
    "maps platform %p and user agent %p to %s",
    async (platform, userAgent, device, kernel) => {
      const { MACHINE, getDeviceName } = await loadWithNavigator({
        platform: platform || undefined,
        userAgent,
      })

      expect(getDeviceName()).toBe(device)
      expect(MACHINE.codename).toBe(device)
      expect(MACHINE.kernel).toBe(kernel)
    }
  )

  it("falls back to web device and made-up kernel for unknown platforms", async () => {
    const { MACHINE, getDeviceName } = await loadWithNavigator({
      platform: "Unknown",
      userAgent: "CustomAgent/1.0",
    })

    expect(getDeviceName()).toBe("Web device")
    expect(MACHINE.kernel).toBe("kyra-kernel 1.0")
    expect(MACHINE.architecture).toBe("x86_64")
  })

  it.each([
    ["Mozilla/5.0 (X11; Linux i686)", "x86"],
    ["Mozilla/5.0 (X11; Linux armv7l)", "arm"],
    ["Mozilla/5.0 (X11; Linux x64)", "x86_64"],
    ["Mozilla/5.0 (X11; Linux aarch64)", "arm64"],
  ])("detects architecture from user agent %p", async (userAgent, arch) => {
    const { MACHINE } = await loadWithNavigator({
      platform: "Linux",
      userAgent,
    })

    expect(MACHINE.architecture).toBe(arch)
  })

  it("uses arm64 for iOS and Android when no hints are available", async () => {
    for (const platform of ["iPhone", "Android"]) {
      vi.resetModules()
      const { MACHINE } = await loadWithNavigator({
        platform,
        userAgent: "Generic",
      })
      expect(MACHINE.architecture).toBe("arm64")
    }
  })

  it("detects ChromeOS from the platform string alone", async () => {
    const { MACHINE, getDeviceName } = await loadWithNavigator({
      platform: "Chrome OS",
      userAgent: "GenericAgent/1.0",
    })

    expect(getDeviceName()).toBe("ChromeOS")
    expect(MACHINE.kernel).toBe("Linux")
  })

  it("falls back to an empty user agent when navigator omits it", async () => {
    const { MACHINE } = await loadWithNavigator({
      platform: "Linux",
      userAgent: undefined,
    })

    expect(MACHINE.architecture).toBe("x86_64")
  })

  it("prefers userAgentData platform when present", async () => {
    const { getDeviceName } = await loadWithNavigator({
      platform: "Linux x86_64",
      userAgentData: { platform: "macOS" },
    })

    expect(getDeviceName()).toBe("macOS")
  })
})
