// @vitest-environment jsdom
import { act, render, screen } from "@testing-library/react"

import { TopBar } from "@/features/top-bar/components/top-bar"
import { useSettingsStore } from "@/store/settings"

type BatteryManagerLike = EventTarget & {
  level: number
  charging: boolean
}

function setGetBattery(getBattery?: () => Promise<BatteryManagerLike>): void {
  const nav = navigator as Navigator & {
    getBattery?: () => Promise<BatteryManagerLike>
  }

  if (getBattery) {
    Object.defineProperty(nav, "getBattery", {
      configurable: true,
      value: getBattery,
    })
    return
  }

  delete nav.getBattery
}

function hasIcon(container: HTMLElement, name: string) {
  return container.querySelector(`.lucide-${name}`) !== null
}

describe("TopBar", () => {
  afterEach(() => {
    setGetBattery(undefined)
  })

  it("renders defaults, the centered music slot, and every status icon branch", () => {
    render(<TopBar />)
    const header = screen.getByRole("banner")

    expect(
      screen.getByRole("button", { name: "Open calendar" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Open control center" })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: /Workspace/ })
    ).not.toBeInTheDocument()
    expect(header.querySelectorAll('[data-slot="music-tray"]')).toHaveLength(1)

    expect(hasIcon(header, "wifi")).toBe(true)
    expect(hasIcon(header, "bluetooth-off")).toBe(true)
    expect(hasIcon(header, "volume-2")).toBe(true)
    expect(hasIcon(header, "plane")).toBe(false)
    expect(hasIcon(header, "moon-star")).toBe(false)
    expect(hasIcon(header, "coffee")).toBe(false)
    expect(hasIcon(header, "battery")).toBe(false)

    act(() => {
      useSettingsStore.setState({
        wifi: true,
        wifiNetworkId: "quiz-master",
        bluetooth: true,
        airplane: true,
        nightLight: true,
        caffeine: true,
        volume: 0,
      })
    })
    expect(hasIcon(header, "wifi-high")).toBe(true)
    expect(hasIcon(header, "bluetooth")).toBe(true)
    expect(hasIcon(header, "bluetooth-off")).toBe(false)
    expect(hasIcon(header, "plane")).toBe(true)
    expect(hasIcon(header, "moon-star")).toBe(true)
    expect(hasIcon(header, "coffee")).toBe(true)
    expect(hasIcon(header, "volume-x")).toBe(true)

    act(() => {
      useSettingsStore.setState({
        wifiNetworkId: "wifi-mantan",
        volume: 30,
      })
    })
    expect(hasIcon(header, "wifi-low")).toBe(true)
    expect(hasIcon(header, "volume-1")).toBe(true)

    act(() => {
      useSettingsStore.setState({
        wifi: false,
        volume: 80,
      })
    })
    expect(hasIcon(header, "wifi-off")).toBe(true)
    expect(hasIcon(header, "volume-2")).toBe(true)
  })

  it("shows unknown network fallback and battery percentage when available", async () => {
    const battery = Object.assign(new EventTarget(), {
      level: 0.42,
      charging: false,
    })
    setGetBattery(vi.fn(() => Promise.resolve(battery)))
    useSettingsStore.setState({
      wifi: true,
      wifiNetworkId: "missing-network",
    })

    const { container } = render(<TopBar />)
    expect(hasIcon(container, "wifi-off")).toBe(true)

    expect(await screen.findByText("42%")).toBeInTheDocument()
    expect(hasIcon(container, "battery-medium")).toBe(true)
  })
})
