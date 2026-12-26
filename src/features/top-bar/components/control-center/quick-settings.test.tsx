// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { QuickSettingsGrid } from "@/features/top-bar/components/control-center/quick-settings"
import { ThemeProvider } from "@/components/theme-provider"
import type { ToggleState } from "@/store/settings"

const defaultState: ToggleState = {
  wifi: true,
  bluetooth: false,
  airplane: false,
  nightLight: false,
  caffeine: false,
}

function renderGrid(
  overrides: Partial<React.ComponentProps<typeof QuickSettingsGrid>> = {}
) {
  const props: React.ComponentProps<typeof QuickSettingsGrid> = {
    state: defaultState,
    wifiNetworkId: "kyranet",
    unlockedWifiIds: [],
    wifiAutoConnect: false,
    onToggle: vi.fn(),
    onConnectWifi: vi.fn(),
    onDisconnectWifi: vi.fn(),
    onWifiAutoConnectChange: vi.fn(),
    ...overrides,
  }
  return {
    props,
    ...render(
      <ThemeProvider defaultTheme="light">
        <QuickSettingsGrid {...props} />
      </ThemeProvider>
    ),
  }
}

describe("QuickSettingsGrid", () => {
  afterEach(() => {
    localStorage.clear()
    document.documentElement.className = ""
  })

  it("renders each toggle with pressed state and dispatches toggle keys", async () => {
    const user = userEvent.setup()
    const { props } = renderGrid()
    const labels: Array<[string, (typeof defaultState)["wifi"]]> = [
      ["Wi-Fi", true],
      ["Bluetooth", false],
      ["Airplane Mode", false],
      ["Night Light", false],
      ["Dark Mode", false],
      ["Caffeine", false],
    ]

    for (const [label, pressed] of labels) {
      expect(screen.getByRole("button", { name: label })).toHaveAttribute(
        "aria-pressed",
        String(pressed)
      )
    }

    for (const [label] of labels.slice(0, 4)) {
      await user.click(screen.getByRole("button", { name: label }))
    }
    for (const [label] of labels.slice(4)) {
      if (label !== "Dark Mode") {
        await user.click(screen.getByRole("button", { name: label }))
      }
    }

    expect(props.onToggle).toHaveBeenNthCalledWith(1, "wifi")
    expect(props.onToggle).toHaveBeenNthCalledWith(2, "bluetooth")
    expect(props.onToggle).toHaveBeenNthCalledWith(3, "airplane")
    expect(props.onToggle).toHaveBeenNthCalledWith(4, "nightLight")
    expect(props.onToggle).toHaveBeenNthCalledWith(5, "caffeine")
  })

  it("expands and collapses the Wi-Fi network panel", async () => {
    const user = userEvent.setup()
    const { props } = renderGrid()
    const trigger = screen.getByRole("button", { name: "Wi-Fi networks" })

    expect(trigger).toHaveAttribute("aria-expanded", "false")
    expect(screen.queryByText("KyraNet")).not.toBeInTheDocument()

    await user.click(trigger)

    expect(trigger).toHaveAttribute("aria-expanded", "true")
    expect(trigger.querySelector("svg")).toHaveClass("rotate-180")
    expect(screen.getByText("KyraNet")).toBeInTheDocument()
    expect(screen.getByText("Connected to KyraNet")).toBeInTheDocument()

    const autoConnect = screen.getByRole("switch", {
      name: "Auto-connect when Wi-Fi turns on",
    })
    await user.click(autoConnect)
    expect(vi.mocked(props.onWifiAutoConnectChange).mock.calls[0]?.[0]).toBe(
      true
    )

    await user.click(trigger)

    expect(trigger).toHaveAttribute("aria-expanded", "false")
    expect(trigger.querySelector("svg")).not.toHaveClass("rotate-180")
    await waitFor(() => {
      expect(screen.queryByText("KyraNet")).not.toBeInTheDocument()
    })
  })

  it("switches the shared theme between dark and light", async () => {
    const user = userEvent.setup()
    renderGrid()
    const darkMode = screen.getByRole("button", { name: "Dark Mode" })

    expect(darkMode).toHaveAttribute("aria-pressed", "false")

    await user.click(darkMode)

    expect(darkMode).toHaveAttribute("aria-pressed", "true")
    expect(document.documentElement).toHaveClass("dark")
    expect(localStorage.getItem("theme")).toBe("dark")

    await user.click(darkMode)

    expect(darkMode).toHaveAttribute("aria-pressed", "false")
    expect(document.documentElement).toHaveClass("light")
    expect(localStorage.getItem("theme")).toBe("light")
  })
})
