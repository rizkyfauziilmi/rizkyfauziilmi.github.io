// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react"

import { ThemeProvider } from "@/components/theme-provider"
import { useTheme } from "@/hooks/use-theme"
import { getSolarTimes } from "@/lib/system/solar"
import { COLOR_SCHEME_QUERY, type Theme } from "@/lib/system/theme"
import { useClockStore } from "@/store/clock"
import { useSettingsStore } from "@/store/settings"

function mockMatchMedia(initialMatches: boolean) {
  const listeners = new Set<() => void>()
  const mediaQuery = {
    matches: initialMatches,
    media: COLOR_SCHEME_QUERY,
    onchange: null,
    addEventListener: vi.fn((event: string, listener: () => void) => {
      if (event === "change") listeners.add(listener)
    }),
    removeEventListener: vi.fn((event: string, listener: () => void) => {
      if (event === "change") listeners.delete(listener)
    }),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }
  const matchMedia = vi.fn(() => mediaQuery as unknown as MediaQueryList)
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: matchMedia,
  })
  return {
    mediaQuery,
    matchMedia,
    setMatches(next: boolean) {
      mediaQuery.matches = next
      for (const listener of listeners) listener()
    },
  }
}

function createWrapper(theme: Theme = "system") {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <ThemeProvider defaultTheme={theme} disableTransitionOnChange={false}>
        {children}
      </ThemeProvider>
    )
  }
}

describe("ThemeProvider", () => {
  const originalMatchMedia = window.matchMedia

  beforeEach(() => {
    window.localStorage.clear()
    document.documentElement.className = ""
    mockMatchMedia(false)
  })

  afterEach(() => {
    vi.useRealTimers()
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: originalMatchMedia,
    })
  })

  it("throws a helpful error when useTheme is used outside the provider", () => {
    expect(() => renderHook(() => useTheme())).toThrow(
      "useTheme must be used within a ThemeProvider"
    )
  })

  it("reads a stored theme and persists changes to the document", () => {
    window.localStorage.setItem("theme", "dark")
    const { result } = renderHook(() => useTheme(), {
      wrapper: createWrapper("light"),
    })

    expect(result.current.theme).toBe("dark")
    expect(result.current.resolvedTheme).toBe("dark")
    expect(document.documentElement).toHaveClass("dark")

    act(() => result.current.setTheme("light"))
    expect(window.localStorage.getItem("theme")).toBe("light")
    expect(result.current.resolvedTheme).toBe("light")
    expect(document.documentElement).toHaveClass("light")
    expect(document.documentElement).not.toHaveClass("dark")
  })

  it("follows system color scheme changes in system mode", () => {
    const media = mockMatchMedia(false)
    const { result, unmount } = renderHook(() => useTheme(), {
      wrapper: createWrapper("system"),
    })

    expect(result.current.resolvedTheme).toBe("light")
    expect(document.documentElement).toHaveClass("light")

    act(() => {
      media.setMatches(true)
    })
    expect(result.current.resolvedTheme).toBe("dark")
    expect(document.documentElement).toHaveClass("dark")

    unmount()
    expect(media.mediaQuery.removeEventListener).toHaveBeenCalledWith(
      "change",
      expect.any(Function)
    )
  })

  it("tracks system color changes without overriding an explicit theme", () => {
    const media = mockMatchMedia(false)
    const { result } = renderHook(() => useTheme(), {
      wrapper: createWrapper("light"),
    })

    act(() => {
      media.setMatches(true)
    })
    expect(result.current.theme).toBe("light")
    expect(result.current.resolvedTheme).toBe("light")
    expect(document.documentElement).toHaveClass("light")
    expect(document.documentElement).not.toHaveClass("dark")
  })

  it("resolves the automatic theme from the shared solar day and night phases", () => {
    const day = new Date(2026, 2, 20, 12)
    const longitude = -day.getTimezoneOffset() / 4
    useSettingsStore.setState({
      solarLocation: { latitude: 0, longitude },
    })
    useClockStore.getState().setManualTime(day)
    window.localStorage.setItem("theme", "sunrise-to-sunset")

    const { result } = renderHook(() => useTheme(), {
      wrapper: createWrapper(),
    })

    expect(result.current.theme).toBe("sunrise-to-sunset")
    expect(result.current.resolvedTheme).toBe("light")
    expect(document.documentElement).toHaveClass("light")

    act(() => {
      useClockStore.getState().setManualTime(new Date(2026, 2, 20, 23, 0))
    })
    expect(result.current.resolvedTheme).toBe("dark")
    expect(document.documentElement).toHaveClass("dark")
  })

  it("switches the automatic theme at the next solar transition", () => {
    vi.useFakeTimers()
    const day = new Date(2026, 2, 20, 12)
    const longitude = -day.getTimezoneOffset() / 4
    const solar = getSolarTimes(day, 0, longitude)!
    vi.setSystemTime(new Date(solar.sunrise.getTime() - 60_000))
    useSettingsStore.setState({
      solarLocation: { latitude: 0, longitude },
    })
    window.localStorage.setItem("theme", "sunrise-to-sunset")

    const { result, unmount } = renderHook(() => useTheme(), {
      wrapper: createWrapper(),
    })
    expect(result.current.resolvedTheme).toBe("dark")

    act(() => {
      vi.advanceTimersByTime(60_000)
    })
    expect(result.current.resolvedTheme).toBe("light")
    expect(document.documentElement).toHaveClass("light")
    unmount()
  })

  it("falls back to the system theme when solar times are unavailable", () => {
    const media = mockMatchMedia(true)
    useSettingsStore.setState({ solarLocation: { latitude: 80, longitude: 0 } })
    useClockStore.getState().setManualTime(new Date(2026, 5, 21, 12))
    window.localStorage.setItem("theme", "sunrise-to-sunset")

    const { result } = renderHook(() => useTheme(), {
      wrapper: createWrapper(),
    })
    expect(result.current.theme).toBe("sunrise-to-sunset")
    expect(result.current.resolvedTheme).toBe("dark")
    expect(document.documentElement).toHaveClass("dark")

    media.setMatches(false)
    const day = new Date(2026, 2, 20, 12)
    const longitude = -day.getTimezoneOffset() / 4
    act(() => {
      useClockStore.getState().setManualTime(day)
      useSettingsStore.getState().setSolarLocation({ latitude: 0, longitude })
    })
    expect(result.current.resolvedTheme).toBe("light")
    expect(document.documentElement).toHaveClass("light")
  })

  it("syncs theme changes from other tabs and ignores unrelated storage events", () => {
    const { result } = renderHook(() => useTheme(), {
      wrapper: createWrapper("light"),
    })

    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: "theme",
          newValue: "dark",
          storageArea: null,
        })
      )
    })
    expect(result.current.theme).toBe("light")

    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: "other",
          newValue: "dark",
          storageArea: window.localStorage,
        })
      )
    })
    expect(result.current.theme).toBe("light")

    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: "theme",
          newValue: "dark",
          storageArea: window.localStorage,
        })
      )
    })
    expect(result.current.theme).toBe("dark")

    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: "theme",
          newValue: null,
          storageArea: window.localStorage,
        })
      )
    })
    expect(result.current.theme).toBe("light")
  })
})
