// @vitest-environment jsdom
import { act, render, screen } from "@testing-library/react"

import { WifiGate } from "@/components/wifi-gate"
import { useSettingsStore } from "@/store/settings"

describe("WifiGate", () => {
  it("renders children while connected and delegates offline apps to their own view", () => {
    const { rerender } = render(
      <WifiGate appId="library" fallback={<p>library offline view</p>}>
        <p>library content</p>
      </WifiGate>
    )
    expect(screen.getByText("library content")).toBeInTheDocument()
    expect(screen.queryByText("library offline view")).not.toBeInTheDocument()

    act(() => {
      useSettingsStore.setState({ wifi: false, wifiNetworkId: null })
    })
    expect(screen.getByText("library offline view")).toBeInTheDocument()
    expect(screen.queryByText("library content")).not.toBeInTheDocument()

    act(() => {
      useSettingsStore.setState({ wifi: true, wifiNetworkId: "unknown" })
    })
    expect(screen.getByText("library offline view")).toBeInTheDocument()

    act(() => {
      useSettingsStore.setState({ wifi: true, wifiNetworkId: "kyranet" })
    })
    expect(screen.getByText("library content")).toBeInTheDocument()

    rerender(
      <WifiGate appId="library" fallback={<p>updated offline view</p>}>
        <p>updated content</p>
      </WifiGate>
    )
    expect(screen.getByText("updated content")).toBeInTheDocument()
  })

  it("never blocks apps that do not declare needWifi", () => {
    useSettingsStore.setState({ wifi: false, wifiNetworkId: null })
    render(
      <WifiGate appId="mail" fallback={<p>mail offline view</p>}>
        <p>mail content</p>
      </WifiGate>
    )

    expect(screen.getByText("mail content")).toBeInTheDocument()
    expect(screen.queryByText("mail offline view")).not.toBeInTheDocument()
  })
})
