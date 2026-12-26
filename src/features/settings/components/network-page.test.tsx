// @vitest-environment jsdom
import { act, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { NetworkPage } from "@/features/settings/components/network-page"
import { useSettingsStore } from "@/store/settings"

async function renderNetworkPage() {
  const result = render(<NetworkPage />)
  await act(async () => {})
  return result
}

describe("NetworkPage", () => {
  it("renders Wi-Fi, Bluetooth, and Airplane Mode sections", async () => {
    await renderNetworkPage()

    expect(screen.getByRole("heading", { name: "Network" })).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Wi-Fi" })).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Bluetooth" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Airplane Mode" })
    ).toBeInTheDocument()

    expect(screen.getByText("Connected to KyraNet")).toBeInTheDocument()
    expect(screen.getByText("Bluetooth is off")).toBeInTheDocument()
    expect(
      screen.getByText("Enabling airplane mode turns off Wi-Fi and Bluetooth.")
    ).toBeInTheDocument()
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })

  it("updates the status summary when Wi-Fi is toggled", async () => {
    const user = userEvent.setup()
    await renderNetworkPage()
    const wifiSwitch = screen.getByRole("switch", { name: "Wi-Fi" })

    expect(wifiSwitch).toHaveAttribute("aria-checked", "true")
    await user.click(wifiSwitch)

    expect(useSettingsStore.getState().wifi).toBe(false)
    expect(wifiSwitch).toHaveAttribute("aria-checked", "false")
    expect(screen.getByText("Wi-Fi is off")).toBeInTheDocument()

    await user.click(wifiSwitch)

    expect(useSettingsStore.getState().wifi).toBe(true)
    expect(wifiSwitch).toHaveAttribute("aria-checked", "true")
    expect(screen.getByText("Not connected")).toBeInTheDocument()
  })

  it("reuses the shared network handlers for connection, disconnection, challenge, and auto-connect", async () => {
    const user = userEvent.setup()
    await renderNetworkPage()

    await user.click(screen.getByLabelText("Connect to KyraNet"))
    expect(useSettingsStore.getState().wifiNetworkId).toBeNull()
    expect(screen.getByText("Not connected")).toBeInTheDocument()

    await user.click(screen.getByLabelText("Connect to KyraNet"))
    expect(useSettingsStore.getState().wifiNetworkId).toBe("kyranet")
    expect(screen.getByText("Connected to KyraNet")).toBeInTheDocument()

    await user.click(screen.getByLabelText("Connect to MathLab_5G"))
    expect(screen.getByText("Calculate: (18 / 3)² × 4")).toBeInTheDocument()
    await user.type(screen.getByLabelText("Password for MathLab_5G"), "144")
    await user.click(screen.getByRole("button", { name: "Connect" }))

    await waitFor(() => {
      expect(useSettingsStore.getState().wifiNetworkId).toBe("math-lab-5g")
    })
    expect(useSettingsStore.getState().unlockedWifiIds).toContain("math-lab-5g")
    expect(screen.getByText("Connected to MathLab_5G")).toBeInTheDocument()

    await user.click(
      screen.getByRole("switch", {
        name: "Auto-connect when Wi-Fi turns on",
      })
    )
    expect(useSettingsStore.getState().wifiAutoConnect).toBe(true)
  })

  it("toggles Bluetooth and shows an empty device state", async () => {
    const user = userEvent.setup()
    await renderNetworkPage()
    const bluetoothSwitch = screen.getByRole("switch", { name: "Bluetooth" })

    expect(bluetoothSwitch).toHaveAttribute("aria-checked", "false")
    expect(screen.getByText("Bluetooth is off")).toBeInTheDocument()
    expect(
      screen.queryByText("No Bluetooth devices found")
    ).not.toBeInTheDocument()

    await user.click(bluetoothSwitch)

    expect(useSettingsStore.getState().bluetooth).toBe(true)
    expect(bluetoothSwitch).toHaveAttribute("aria-checked", "true")
    expect(screen.getByText("No Bluetooth devices found")).toBeInTheDocument()
    expect(screen.queryByText("Bluetooth is off")).not.toBeInTheDocument()
  })

  it("turns off Wi-Fi and Bluetooth for airplane mode without restoring them", async () => {
    const user = userEvent.setup()
    await act(async () => {
      useSettingsStore.setState({
        wifi: true,
        bluetooth: true,
        wifiNetworkId: "kyranet",
      })
    })
    await renderNetworkPage()
    const airplaneSwitch = screen.getByRole("switch", {
      name: "Airplane Mode",
    })

    await user.click(airplaneSwitch)

    expect(useSettingsStore.getState()).toMatchObject({
      airplane: true,
      wifi: false,
      bluetooth: false,
      wifiNetworkId: null,
    })
    const alert = screen.getByRole("alert")
    expect(alert).toHaveTextContent("Airplane mode is on")
    expect(alert).toHaveTextContent(
      "Wi-Fi and Bluetooth were turned off. Turning airplane mode off will not restore them automatically."
    )
    expect(screen.getByRole("switch", { name: "Wi-Fi" })).toHaveAttribute(
      "aria-checked",
      "false"
    )
    expect(screen.getByRole("switch", { name: "Bluetooth" })).toHaveAttribute(
      "aria-checked",
      "false"
    )

    await user.click(airplaneSwitch)

    expect(useSettingsStore.getState()).toMatchObject({
      airplane: false,
      wifi: false,
      bluetooth: false,
    })
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })

  it("keeps Wi-Fi and Bluetooth switches usable while airplane mode is active", async () => {
    const user = userEvent.setup()
    await act(async () => {
      useSettingsStore.setState({
        airplane: true,
        wifi: false,
        bluetooth: false,
        wifiNetworkId: null,
      })
    })
    await renderNetworkPage()
    const wifiSwitch = screen.getByRole("switch", { name: "Wi-Fi" })
    const bluetoothSwitch = screen.getByRole("switch", { name: "Bluetooth" })

    expect(wifiSwitch).not.toBeDisabled()
    expect(bluetoothSwitch).not.toBeDisabled()

    await user.click(wifiSwitch)
    await user.click(bluetoothSwitch)

    expect(useSettingsStore.getState()).toMatchObject({
      airplane: true,
      wifi: true,
      bluetooth: true,
    })
    expect(screen.getByRole("alert")).toBeInTheDocument()
  })
})
