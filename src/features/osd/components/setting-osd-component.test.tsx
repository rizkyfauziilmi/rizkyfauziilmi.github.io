// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react"

vi.mock("motion/react", async () => {
  const React = await import("react")
  return {
    AnimatePresence: ({ children }: { children: React.ReactNode }) =>
      React.createElement(React.Fragment, null, children),
    motion: {
      div: (props: Record<string, unknown>) => {
        const rest = { ...props }
        for (const key of ["initial", "animate", "exit", "transition"]) {
          delete rest[key]
        }
        return React.createElement("div", rest)
      },
    },
  }
})

import { ThemeProvider } from "@/components/theme-provider"
import { SettingOsd } from "@/features/osd/components/setting-osd"
import { useTheme } from "@/hooks/use-theme"
import { DEFAULT_OSD_EVENTS, type OsdEventKey } from "@/lib/system/osd"
import { COLOR_SCHEME_QUERY } from "@/lib/system/theme"
import { useClockStore } from "@/store/clock"
import { useSettingsStore } from "@/store/settings"

function ThemeControl() {
  const { setTheme } = useTheme()
  return (
    <>
      <button type="button" onClick={() => setTheme("dark")}>
        Go dark
      </button>
      <button type="button" onClick={() => setTheme("light")}>
        Go light
      </button>
      <button type="button" onClick={() => setTheme("system")}>
        Use system
      </button>
      <button type="button" onClick={() => setTheme("sunrise-to-sunset")}>
        Go auto
      </button>
    </>
  )
}

function renderOsd(defaultTheme: "light" | "dark" | "system" = "light") {
  return render(
    <ThemeProvider
      defaultTheme={defaultTheme}
      disableTransitionOnChange={false}
    >
      <SettingOsd />
      <ThemeControl />
    </ThemeProvider>
  )
}

function enableOsdEvents(...keys: OsdEventKey[]) {
  const osdEvents = { ...DEFAULT_OSD_EVENTS }
  for (const key of keys) osdEvents[key] = true
  useSettingsStore.setState({ osdEvents })
}

function mockMatchMedia(matches: boolean) {
  let changeListener: (() => void) | null = null
  let currentMatches = matches
  const mediaQuery = {
    get matches() {
      return currentMatches
    },
    media: COLOR_SCHEME_QUERY,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: (_type: string, listener: () => void) => {
      changeListener = listener
    },
    removeEventListener: vi.fn(),
    dispatchEvent: () => false,
  }
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: vi.fn((query: string) => ({
      ...mediaQuery,
      media: query,
      matches: query === COLOR_SCHEME_QUERY ? currentMatches : false,
    })),
  })
  return {
    setMatches(next: boolean) {
      currentMatches = next
    },
    emitChange() {
      changeListener?.()
    },
  }
}

describe("SettingOsd component", () => {
  const originalMatchMedia = window.matchMedia

  beforeEach(() => {
    vi.useFakeTimers()
    window.localStorage.clear()
    document.documentElement.className = ""
  })

  afterEach(() => {
    vi.useRealTimers()
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: originalMatchMedia,
    })
  })

  it("shows enabled settings changes, resets its timer, and hides after 1.8s", () => {
    enableOsdEvents("nightLight")
    renderOsd()

    act(() => {
      useSettingsStore.setState({ nightLight: true })
    })
    expect(screen.getByRole("status")).toHaveTextContent("Night light")
    expect(screen.getByText("Turned on")).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(1000)
      useSettingsStore.setState({ volume: 0 })
    })
    expect(screen.getByText("System volume")).toBeInTheDocument()
    expect(screen.getByText("0%")).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(1799)
    })
    expect(screen.getByRole("status")).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })

  it("keeps disabled events silent until their preference is enabled", () => {
    useSettingsStore.getState().setOsdEventEnabled("nightLight", false)
    renderOsd()

    act(() => {
      useSettingsStore.setState({ nightLight: true })
    })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()

    act(() => {
      useSettingsStore.getState().setOsdEventEnabled("nightLight", true)
      useSettingsStore.setState({ nightLight: false })
    })
    expect(screen.getByRole("status")).toHaveTextContent("Night light")
    expect(screen.getByText("Turned off")).toBeInTheDocument()
  })

  it("suppresses every card when the master switch is off and dismisses active cards", () => {
    renderOsd()
    act(() => {
      useSettingsStore.setState({ volume: 42 })
    })
    expect(screen.getByRole("status")).toHaveTextContent("System volume")

    act(() => {
      useSettingsStore.getState().setOsdEnabled(false)
    })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()

    act(() => {
      useSettingsStore.setState({ volume: 20 })
    })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()

    act(() => {
      useSettingsStore.getState().setOsdEnabled(true)
      useSettingsStore.setState({ brightness: 30 })
    })
    expect(screen.getByRole("status")).toHaveTextContent("Brightness")

    act(() => {
      useSettingsStore.getState().setOsdEventEnabled("brightness", false)
    })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })

  it("shows theme cards only when an explicit action changes resolvedTheme", () => {
    enableOsdEvents("theme")
    mockMatchMedia(false)
    renderOsd("light")

    fireEvent.click(screen.getByRole("button", { name: "Go dark" }))
    expect(screen.getByRole("status")).toHaveTextContent("Dark mode")
    expect(screen.getByText("Turned on")).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(1800)
    })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Go light" }))
    expect(screen.getByRole("status")).toHaveTextContent("Dark mode")
    expect(screen.getByText("Turned off")).toBeInTheDocument()
  })

  it("shows the card when enabling automatic theme changes the resolved theme", () => {
    enableOsdEvents("theme")
    mockMatchMedia(false)
    useSettingsStore.setState({ solarLocation: { latitude: 0, longitude: 0 } })
    useClockStore.getState().setManualTime(new Date(2026, 2, 20, 23, 0))
    renderOsd("light")

    fireEvent.click(screen.getByRole("button", { name: "Go auto" }))
    expect(screen.getByRole("status")).toHaveTextContent("Dark mode")
    expect(screen.getByText("Turned on")).toBeInTheDocument()
  })

  it("keeps theme preference changes that resolve to the same theme silent", () => {
    enableOsdEvents("theme")
    mockMatchMedia(true)
    window.localStorage.setItem("theme", "system")
    renderOsd("system")

    fireEvent.click(screen.getByRole("button", { name: "Go dark" }))
    fireEvent.click(screen.getByRole("button", { name: "Use system" }))
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })

  it("keeps automatic system and cross-tab theme transitions silent", () => {
    enableOsdEvents("theme")
    const media = mockMatchMedia(false)
    window.localStorage.setItem("theme", "system")
    renderOsd("system")

    act(() => {
      media.setMatches(true)
      media.emitChange()
    })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()

    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: "theme",
          newValue: "light",
          storageArea: window.localStorage,
        })
      )
    })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })

  it("keeps the theme card hidden when its preference is off", () => {
    useSettingsStore.getState().setOsdEventEnabled("theme", false)
    mockMatchMedia(false)
    renderOsd("light")

    fireEvent.click(screen.getByRole("button", { name: "Go dark" }))
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })

  it("cleans up timers and subscriptions on unmount", () => {
    enableOsdEvents("caffeine")
    const { unmount } = renderOsd()
    act(() => {
      useSettingsStore.setState({ caffeine: true })
    })
    expect(screen.getByText("Caffeine")).toBeInTheDocument()

    unmount()
    expect(vi.getTimerCount()).toBe(0)

    act(() => {
      useSettingsStore.setState({ caffeine: false })
    })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })
})
