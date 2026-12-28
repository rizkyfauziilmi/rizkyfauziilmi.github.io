// @vitest-environment jsdom
import { act, render, screen } from "@testing-library/react"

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
import { useNightLightSchedule } from "@/hooks/use-night-light-schedule"
import { getSolarTimes } from "@/lib/system/solar"
import { useClockStore } from "@/store/clock"
import { useSettingsStore } from "@/store/settings"

function ScheduleHost() {
  useNightLightSchedule()
  return null
}

function ScheduleOsdHost() {
  useNightLightSchedule()
  return (
    <ThemeProvider defaultTheme="light" disableTransitionOnChange={false}>
      <SettingOsd />
    </ThemeProvider>
  )
}

const HOUR_MS = 60 * 60 * 1000

describe("useNightLightSchedule", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    delete (document as unknown as Record<string, unknown>).visibilityState
  })

  it("does nothing in manual mode", () => {
    vi.setSystemTime(new Date(2026, 0, 1, 20, 0))
    useSettingsStore.setState({
      nightLight: false,
      nightLightSchedule: "manual",
    })

    const { unmount } = render(<ScheduleHost />)

    expect(useSettingsStore.getState().nightLight).toBe(false)
    expect(vi.getTimerCount()).toBe(0)
    unmount()
  })

  it("applies custom schedules, keeps manual overrides, and updates on boundaries", () => {
    vi.setSystemTime(new Date(2026, 0, 1, 20, 0))
    useSettingsStore.setState({
      nightLight: false,
      nightLightSchedule: "custom",
      nightLightScheduleStart: "19:00",
      nightLightScheduleEnd: "06:00",
    })

    const { unmount } = render(<ScheduleHost />)

    expect(useSettingsStore.getState().nightLight).toBe(true)

    act(() => {
      useSettingsStore.getState().setNightLight(false)
    })
    expect(useSettingsStore.getState().nightLight).toBe(false)

    act(() => {
      vi.advanceTimersByTime(10 * HOUR_MS)
    })
    expect(useSettingsStore.getState().nightLight).toBe(false)

    act(() => {
      vi.advanceTimersByTime(13 * HOUR_MS)
    })
    expect(useSettingsStore.getState().nightLight).toBe(true)

    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it("re-evaluates on visibility changes and ignores hidden transitions", () => {
    vi.setSystemTime(new Date(2026, 0, 1, 20, 0))
    useSettingsStore.setState({
      nightLight: true,
      nightLightSchedule: "custom",
      nightLightScheduleStart: "19:00",
      nightLightScheduleEnd: "06:00",
    })

    const { unmount } = render(<ScheduleHost />)

    vi.setSystemTime(new Date(2026, 0, 2, 7, 0))
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "hidden",
    })
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"))
    })
    expect(useSettingsStore.getState().nightLight).toBe(true)

    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "visible",
    })
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"))
    })
    expect(useSettingsStore.getState().nightLight).toBe(false)
    unmount()
  })

  it("keeps a manual override while an active schedule re-evaluates", () => {
    vi.setSystemTime(new Date(2026, 0, 1, 20, 0))
    useSettingsStore.setState({
      nightLight: false,
      nightLightSchedule: "custom",
      nightLightScheduleStart: "19:00",
      nightLightScheduleEnd: "06:00",
    })

    const { unmount } = render(<ScheduleHost />)
    expect(useSettingsStore.getState().nightLight).toBe(true)

    act(() => {
      useSettingsStore.getState().setNightLight(false)
    })
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"))
    })
    expect(useSettingsStore.getState().nightLight).toBe(false)
    unmount()
  })

  it("follows manual OS clock offsets and re-evaluates immediately", () => {
    vi.setSystemTime(new Date(2026, 0, 1, 12, 0))
    useSettingsStore.setState({
      nightLight: false,
      nightLightSchedule: "custom",
      nightLightScheduleStart: "19:00",
      nightLightScheduleEnd: "06:00",
    })

    const { unmount } = render(<ScheduleHost />)
    expect(useSettingsStore.getState().nightLight).toBe(false)

    act(() => {
      useClockStore.getState().setManualTime(new Date(2026, 0, 1, 20, 0))
    })
    expect(useSettingsStore.getState().nightLight).toBe(true)

    act(() => {
      useClockStore.getState().setManualTime(new Date(2026, 0, 2, 7, 0))
    })
    expect(useSettingsStore.getState().nightLight).toBe(false)

    act(() => {
      useClockStore.getState().setAutomaticTime()
    })
    expect(useSettingsStore.getState().nightLight).toBe(false)
    unmount()
  })

  it("handles sunset schedules with and without stored coordinates", () => {
    const day = new Date(2026, 2, 20, 12)
    const solar = getSolarTimes(day, 0, 0)!
    vi.setSystemTime(new Date(solar.sunrise.getTime() - 60_000))

    useSettingsStore.setState({
      nightLight: false,
      nightLightSchedule: "sunset-to-sunrise",
      solarLocation: null,
    })
    const withoutLocation = render(<ScheduleHost />)
    expect(useSettingsStore.getState().nightLight).toBe(false)
    withoutLocation.unmount()

    act(() => {
      useSettingsStore.getState().setSolarLocation({
        latitude: 0,
        longitude: 0,
      })
    })
    const withLocation = render(<ScheduleHost />)
    expect(useSettingsStore.getState().nightLight).toBe(true)
    withLocation.unmount()
  })

  it("keeps schedule-driven Night Light changes silent in the OSD", () => {
    vi.setSystemTime(new Date(2026, 0, 1, 20, 0))
    useSettingsStore.setState({
      nightLight: false,
      nightLightSchedule: "custom",
      nightLightScheduleStart: "19:00",
      nightLightScheduleEnd: "06:00",
      osdEvents: { ...useSettingsStore.getState().osdEvents, nightLight: true },
    })

    const { unmount } = render(<ScheduleOsdHost />)
    expect(useSettingsStore.getState().nightLight).toBe(true)
    expect(screen.queryByRole("status")).not.toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(13 * HOUR_MS)
    })
    expect(useSettingsStore.getState().nightLight).toBe(false)
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
    unmount()
  })

  it("does not change state when an automatic schedule is invalid", () => {
    vi.setSystemTime(new Date(2026, 0, 1, 20, 0))
    useSettingsStore.setState({
      nightLight: false,
      nightLightSchedule: "custom",
      nightLightScheduleStart: "19:00",
      nightLightScheduleEnd: "19:00",
    })

    const { unmount } = render(<ScheduleHost />)
    expect(useSettingsStore.getState().nightLight).toBe(false)
    unmount()
  })
})
