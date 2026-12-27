// @vitest-environment jsdom
import {
  disableTransitionsTemporarily,
  getSystemTheme,
  isTheme,
} from "@/lib/system/theme"

describe("theme helpers", () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    document.head.querySelectorAll("style").forEach((style) => style.remove())
  })

  it("validates persisted theme names", () => {
    expect(isTheme(null)).toBe(false)
    expect(isTheme("blue")).toBe(false)
    expect(isTheme("dark")).toBe(true)
    expect(isTheme("light")).toBe(true)
    expect(isTheme("system")).toBe(true)
    expect(isTheme("sunrise-to-sunset")).toBe(true)
  })

  it("resolves the system color scheme from matchMedia", () => {
    const matchMedia = vi.fn((query: string) => ({
      matches: query === "(prefers-color-scheme: dark)",
      media: query,
    }))
    vi.stubGlobal("matchMedia", matchMedia)

    expect(getSystemTheme()).toBe("dark")

    matchMedia.mockReturnValue({ matches: false, media: "" } as never)
    expect(getSystemTheme()).toBe("light")
  })

  it("injects transition suppression and removes it after two frames", () => {
    const frames: FrameRequestCallback[] = []
    vi.stubGlobal(
      "requestAnimationFrame",
      vi.fn((callback: FrameRequestCallback) => {
        frames.push(callback)
        return frames.length
      })
    )
    const computedStyle = vi.spyOn(window, "getComputedStyle")

    const restore = disableTransitionsTemporarily()
    const style = document.head.querySelector("style")
    expect(style?.textContent).toContain("transition:none!important")

    restore()
    expect(computedStyle).toHaveBeenCalledWith(document.body)
    expect(frames).toHaveLength(1)
    frames.shift()?.(16)
    expect(style?.isConnected).toBe(true)
    expect(frames).toHaveLength(1)
    frames.shift()?.(32)
    expect(style?.isConnected).toBe(false)
  })
})
