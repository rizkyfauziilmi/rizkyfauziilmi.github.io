// @vitest-environment jsdom
import { act, render, screen } from "@testing-library/react"

import { MusicOffline } from "@/features/music/components/music-offline"
import { TRACKS } from "@/lib/music/tracks"
import { useMusicPlaybackStore } from "@/store/music-playback"
import { useMusicStore } from "@/store/music"
import { useSettingsStore } from "@/store/settings"

const track = TRACKS[0]

describe("MusicOffline", () => {
  it("shows the paused track, waveform, copy, and live connection status", () => {
    useMusicStore.setState({ currentId: track.id })
    useMusicPlaybackStore.setState({ currentTime: 12 })
    useSettingsStore.setState({ wifi: false, wifiNetworkId: null })
    const { container } = render(<MusicOffline />)

    expect(screen.getByText("Signal lost mid-spin")).toBeInTheDocument()
    expect(
      screen.getByText(/Music stays in the tray with your queue intact/)
    ).toBeInTheDocument()
    expect(screen.getByText(track.title)).toBeInTheDocument()
    expect(
      screen.getByText(`${track.artist} · ${track.mood}`)
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        `0:12 / ${Math.floor(track.duration / 60)}:${String(
          Math.floor(track.duration % 60)
        ).padStart(2, "0")}`
      )
    ).toBeInTheDocument()
    expect(screen.getByText("Paused")).toBeInTheDocument()
    expect(screen.getByText("Wi-Fi is off")).toBeInTheDocument()
    expect(screen.queryByText("Feeling bored?")).not.toBeInTheDocument()
    expect(
      container.querySelector('[data-slot="music-artwork"]')
    ).not.toBeNull()

    act(() => {
      useSettingsStore.setState({ wifi: true, wifiNetworkId: "kyranet" })
    })
    expect(screen.getByText("Connected to KyraNet")).toBeInTheDocument()
  })

  it("falls back to a vinyl motif when no track can be resolved", () => {
    useMusicStore.setState({ currentId: "missing" })
    useSettingsStore.setState({ wifi: false, wifiNetworkId: null })
    const { container } = render(<MusicOffline />)

    expect(
      screen.getByText("Pick a track again once you're back online.")
    ).toBeInTheDocument()
    expect(container.querySelector('[data-slot="music-artwork"]')).toBeNull()
  })
})
