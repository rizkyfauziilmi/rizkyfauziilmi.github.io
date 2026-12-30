// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { ThemeProvider } from "@/components/theme-provider"
import { ControlCenterCard } from "@/features/top-bar/components/control-center/control-center-card"
import type { ToggleState } from "@/store/settings"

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

const quickSettings: ToggleState = {
  wifi: true,
  bluetooth: false,
  airplane: false,
  nightLight: false,
  caffeine: false,
}

function renderCard(
  overrides: Partial<React.ComponentProps<typeof ControlCenterCard>> = {}
) {
  const props: React.ComponentProps<typeof ControlCenterCard> = {
    quickSettings,
    wifiNetworkId: "kyranet",
    unlockedWifiIds: [],
    wifiAutoConnect: false,
    onToggle: vi.fn(),
    onConnectWifi: vi.fn(),
    onDisconnectWifi: vi.fn(),
    onWifiAutoConnectChange: vi.fn(),
    volume: 66,
    brightness: 62,
    onVolumeChange: vi.fn(),
    onBrightnessChange: vi.fn(),
    onSettingsOpen: vi.fn(),
    onSessionOpen: vi.fn(),
    ...overrides,
  }
  return {
    props,
    ...render(
      <ThemeProvider defaultTheme="light">
        <ControlCenterCard {...props} />
      </ThemeProvider>
    ),
  }
}

describe("ControlCenterCard", () => {
  afterEach(() => {
    setGetBattery(undefined)
    localStorage.clear()
    document.documentElement.className = ""
  })

  it("renders profile actions, quick toggles, and wired sliders", async () => {
    const user = userEvent.setup()
    const { container, props } = renderCard()

    expect(screen.getByText("Rizky")).toBeInTheDocument()
    expect(screen.getByText("Software Developer")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Settings" })).toBeInTheDocument()
    expect(screen.queryByText("Battery")).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Bluetooth" }))
    expect(props.onToggle).toHaveBeenCalledWith("bluetooth")

    expect(screen.queryByText("Bells Before Sunrise")).not.toBeInTheDocument()
    const sliders = container.querySelectorAll('input[type="range"]')
    expect(sliders).toHaveLength(2)
    fireEvent.change(sliders[0], { target: { value: "70" } })
    fireEvent.change(sliders[1], { target: { value: "50" } })

    expect(props.onVolumeChange).toHaveBeenCalled()
    expect(props.onBrightnessChange).toHaveBeenCalled()
    expect(typeof vi.mocked(props.onVolumeChange).mock.calls[0]?.[0]).toBe(
      "number"
    )
    expect(typeof vi.mocked(props.onBrightnessChange).mock.calls[0]?.[0]).toBe(
      "number"
    )

    await user.click(screen.getByRole("button", { name: "Settings" }))
    expect(props.onSettingsOpen).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole("button", { name: "Session options" }))
    expect(props.onSessionOpen).toHaveBeenCalledTimes(1)
  })

  it("shows the battery item and percentage when available", async () => {
    const battery = Object.assign(new EventTarget(), {
      level: 0.42,
      charging: false,
    })
    setGetBattery(vi.fn(() => Promise.resolve(battery)))
    const { container } = renderCard()

    expect(await screen.findByText("Battery")).toBeInTheDocument()
    expect(screen.getByText("42%")).toBeInTheDocument()
    expect(container.querySelector(".lucide-battery-medium")).not.toBeNull()
  })
})
