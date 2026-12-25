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
import { COLOR_SCHEME_QUERY } from "@/lib/system/theme"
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

  it("shows settings changes, resets its timer, and hides after 1.8s", () => {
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

  it("shows theme changes and resolves system dark mode", () => {
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: vi.fn((query: string) => ({
        matches: query === COLOR_SCHEME_QUERY,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    })
    window.localStorage.setItem("theme", "system")
    renderOsd("system")

    // Switching between themes reports the target resolved variant.
    fireEvent.click(screen.getByRole("button", { name: "Go dark" }))
    expect(screen.getByText("Dark mode")).toBeInTheDocument()
    expect(screen.getByText("Turned on")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Go light" }))
    expect(screen.getByText("Turned off")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Use system" }))
    expect(screen.getByText("Turned on")).toBeInTheDocument()
  })

  it("cleans up timers and subscriptions on unmount", () => {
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
