// @vitest-environment jsdom
import { act, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { ThemeProvider } from "@/components/theme-provider"
import { ControlCenterMenu } from "@/features/top-bar/components/control-center/control-center-menu"
import { useMusicStore } from "@/store/music"
import { useSessionStore } from "@/store/session"
import { useSettingsStore } from "@/store/settings"
import { useWindowStore } from "@/store/windows"

function renderMenu() {
  return render(
    <ThemeProvider defaultTheme="light">
      <ControlCenterMenu />
    </ThemeProvider>
  )
}

describe("ControlCenterMenu", () => {
  afterEach(() => {
    localStorage.clear()
    document.documentElement.className = ""
  })

  it("opens and closes the popover and forwards toggle changes to settings", async () => {
    const user = userEvent.setup()
    useMusicStore.setState({ active: true })
    renderMenu()
    const trigger = screen.getByRole("button", { name: "Open control center" })

    expect(screen.queryByText("Software Developer")).not.toBeInTheDocument()

    await user.click(trigger)

    expect(await screen.findByText("Software Developer")).toBeInTheDocument()
    expect(screen.getByText("Control center")).toBeInTheDocument()

    const controlCard = screen
      .getByText("Software Developer")
      .closest('[data-slot="card"]')
    const mediaCard = screen
      .getByText("Bells Before Sunrise")
      .closest('[data-slot="music-media-card"]')
    expect(controlCard).not.toBeNull()
    expect(mediaCard).not.toBeNull()
    expect(controlCard?.contains(mediaCard as Node)).toBe(false)
    expect(
      (controlCard as Node).compareDocumentPosition(mediaCard as Node) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()

    await user.click(screen.getByRole("button", { name: "Bluetooth" }))
    expect(useSettingsStore.getState().bluetooth).toBe(true)

    await user.click(trigger)
    await waitFor(() => {
      expect(screen.queryByText("Software Developer")).not.toBeInTheDocument()
    })
  })

  it("hides the media card when Music is inactive or exits", async () => {
    const user = userEvent.setup()
    renderMenu()
    await user.click(
      screen.getByRole("button", { name: "Open control center" })
    )
    await screen.findByText("Software Developer")
    expect(screen.queryByText("Bells Before Sunrise")).not.toBeInTheDocument()

    act(() => {
      useMusicStore.setState({ active: true })
    })
    expect(await screen.findByText("Bells Before Sunrise")).toBeInTheDocument()

    act(() => {
      useWindowStore.getState().resetWindows()
    })
    await waitFor(() =>
      expect(screen.queryByText("Bells Before Sunrise")).not.toBeInTheDocument()
    )
  })

  it("wires Wi-Fi connection, disconnection, and auto-connect controls", async () => {
    const user = userEvent.setup()
    renderMenu()
    await user.click(
      screen.getByRole("button", { name: "Open control center" })
    )
    await user.click(
      await screen.findByRole("button", { name: "Wi-Fi networks" })
    )
    await user.click(await screen.findByLabelText("Connect to MathLab_5G"))
    await user.type(screen.getByLabelText("Password for MathLab_5G"), "144")
    await user.click(screen.getByRole("button", { name: "Connect" }))

    await waitFor(() => {
      expect(useSettingsStore.getState().wifiNetworkId).toBe("math-lab-5g")
    })
    expect(useSettingsStore.getState().unlockedWifiIds).toContain("math-lab-5g")

    await user.click(screen.getByLabelText("Connect to MathLab_5G"))
    expect(useSettingsStore.getState().wifiNetworkId).toBeNull()
    expect(screen.getByText("Not connected")).toBeInTheDocument()

    await user.click(
      screen.getByRole("switch", {
        name: "Auto-connect when Wi-Fi turns on",
      })
    )
    expect(useSettingsStore.getState().wifiAutoConnect).toBe(true)
  })

  it("opens one Settings window and focuses it on repeated clicks", async () => {
    const user = userEvent.setup()
    renderMenu()

    await user.click(
      screen.getByRole("button", { name: "Open control center" })
    )
    await user.click(await screen.findByRole("button", { name: "Settings" }))

    const settingsWindows = Object.values(
      useWindowStore.getState().windows
    ).filter((win) => win.appId === "settings")
    expect(settingsWindows).toHaveLength(1)
    expect(useWindowStore.getState().focusedId).toBe(settingsWindows[0].id)
    await waitFor(() => {
      expect(screen.queryByText("Software Developer")).not.toBeInTheDocument()
    })

    await user.click(
      screen.getByRole("button", { name: "Open control center" })
    )
    await user.click(await screen.findByRole("button", { name: "Settings" }))
    expect(
      Object.values(useWindowStore.getState().windows).filter(
        (win) => win.appId === "settings"
      )
    ).toHaveLength(1)
  })

  it("closes the popover and opens session actions", async () => {
    const user = userEvent.setup()
    renderMenu()
    await user.click(
      screen.getByRole("button", { name: "Open control center" })
    )
    await screen.findByText("Software Developer")

    await user.click(screen.getByRole("button", { name: "Session options" }))

    expect(useSessionStore.getState().sessionActionsOpen).toBe(true)
    await waitFor(() => {
      expect(screen.queryByText("Software Developer")).not.toBeInTheDocument()
    })
  })

  it("resets the popover when the session screen changes", async () => {
    const user = userEvent.setup()
    renderMenu()
    await user.click(
      screen.getByRole("button", { name: "Open control center" })
    )
    await screen.findByText("Software Developer")

    act(() => {
      useSessionStore.setState({ screen: "desktop", sessionActionsOpen: false })
    })

    expect(screen.queryByText("Software Developer")).not.toBeInTheDocument()
    await user.click(
      screen.getByRole("button", { name: "Open control center" })
    )
    expect(await screen.findByText("Software Developer")).toBeInTheDocument()
  })
})
