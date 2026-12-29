// @vitest-environment jsdom
import { act, render, screen, within } from "@testing-library/react"

import { GamesOffline } from "@/features/games/components/games-offline"
import { GAME_CATALOG } from "@/lib/games/catalog"
import { useSettingsStore } from "@/store/settings"

const steamGameCount = GAME_CATALOG.filter(
  (game) => game.kind === "steam"
).length

describe("GamesOffline", () => {
  it("shows the offline illustration, local catalog counts, and connection status", () => {
    useSettingsStore.setState({ wifi: false, wifiNetworkId: null })
    render(<GamesOffline />)

    expect(screen.getByText("Game Library is offline")).toBeInTheDocument()
    expect(
      screen.getByText(
        new RegExp(`${steamGameCount} Steam favorites and placeholder entry`)
      )
    ).toBeInTheDocument()
    expect(
      screen.getByText(`Local catalog · ${GAME_CATALOG.length} entries`)
    ).toBeInTheDocument()
    expect(screen.getByText("Wi-Fi is off")).toBeInTheDocument()

    const favorites = screen.getByText("Steam favorites").parentElement
    const placeholder = screen.getByText("Placeholder").parentElement
    expect(
      within(favorites!).getByText(String(steamGameCount))
    ).toBeInTheDocument()
    expect(within(placeholder!).getByText("1")).toBeInTheDocument()

    act(() => {
      useSettingsStore.setState({ wifi: true, wifiNetworkId: null })
    })
    expect(screen.getByText("Not connected")).toBeInTheDocument()

    act(() => {
      useSettingsStore.setState({ wifi: true, wifiNetworkId: "kyranet" })
    })
    expect(screen.getByText("Connected to KyraNet")).toBeInTheDocument()
  })
})
