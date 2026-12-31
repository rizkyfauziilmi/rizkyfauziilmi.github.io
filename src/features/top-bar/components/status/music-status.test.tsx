// @vitest-environment jsdom
import { act, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { MusicStatus } from "@/features/top-bar/components/status/music-status"
import { TRACKS } from "@/lib/music/tracks"
import { useMusicPlaybackStore } from "@/store/music-playback"
import { useMusicStore } from "@/store/music"
import { useOsdUiStore } from "@/store/osd"
import { useSettingsStore } from "@/store/settings"
import { useWindowStore } from "@/store/windows"

const track = TRACKS[0]

function showMusicTray() {
  useOsdUiStore.setState({ musicTrayPhase: "visible" })
}

describe("MusicStatus", () => {
  it("shows the active track and hides the tray after Exit Music", async () => {
    const user = userEvent.setup()
    useMusicStore.setState({ active: true, currentId: track.id })
    useMusicPlaybackStore.setState({
      status: "playing",
      currentTime: 134,
      duration: 270,
    })
    useWindowStore.getState().openWindow("finder")
    useWindowStore.getState().openOrFocusApp("music")
    showMusicTray()
    const finderWindow = Object.values(useWindowStore.getState().windows).find(
      (win) => win.appId === "finder"
    )!

    const { container } = render(<MusicStatus />)
    const button = screen.getByRole("button", {
      name: `Now playing: ${track.title} by ${track.artist}`,
    })
    expect(button).toHaveAttribute("title", `${track.title} — ${track.artist}`)
    expect(button).toHaveTextContent(track.title)
    expect(button).not.toHaveTextContent("Music")
    expect(screen.queryByRole("button", { name: "Open Music" })).toBeNull()
    expect(container.querySelector('[data-slot="music-eq"]')).toHaveAttribute(
      "data-playing",
      "true"
    )

    act(() => {
      useMusicPlaybackStore.setState({ status: "loading" })
    })
    expect(container.querySelector('[data-slot="music-eq"]')).toHaveAttribute(
      "data-playing",
      "true"
    )

    act(() => {
      useMusicPlaybackStore.setState({ status: "paused", error: null })
    })
    expect(container.querySelector('[data-slot="music-eq"]')).toHaveAttribute(
      "data-playing",
      "false"
    )

    await user.click(button)
    const exitButton = await screen.findByRole("button", {
      name: "Exit Music",
    })
    const popover = screen
      .getByText(`${track.artist} · ${track.mood}`)
      .closest('[data-slot="popover-content"]')
    expect(popover).not.toBeNull()
    expect(popover).toHaveAttribute("data-align", "center")
    expect(popover).toHaveTextContent(track.title)
    expect(screen.getByText("2:14")).toBeInTheDocument()
    expect(screen.getByText("4:30")).toBeInTheDocument()
    expect(
      (popover as HTMLElement).querySelector('[data-slot="music-artwork"]')
    ).not.toBeNull()
    expect(
      screen.getByRole("button", { name: "Open Music" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Previous track" })
    ).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Next track" })
    ).toBeInTheDocument()
    await user.click(exitButton)
    expect(useMusicStore.getState().active).toBe(false)
    expect(useWindowStore.getState().windows).toEqual({
      [finderWindow.id]: finderWindow,
    })
    expect(useWindowStore.getState().focusedId).toBe(finderWindow.id)
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: "Exit Music" })
      ).not.toBeInTheDocument()
    )
    expect(
      screen.queryByRole("button", { name: /Now playing:/ })
    ).not.toBeInTheDocument()
  })

  it("hides and restores every Music window instance from the tray", async () => {
    const user = userEvent.setup()
    useWindowStore.getState().openWindow("music")
    useWindowStore.getState().openWindow("music")
    showMusicTray()
    const musicWindows = () =>
      Object.values(useWindowStore.getState().windows).filter(
        (win) => win.appId === "music"
      )
    expect(musicWindows()).toHaveLength(2)
    expect(musicWindows().every((win) => !win.minimized)).toBe(true)

    render(<MusicStatus />)
    const trigger = screen.getByRole("button", {
      name: new RegExp(`Now playing: ${track.title}`),
    })
    await user.click(trigger)
    await user.click(await screen.findByRole("button", { name: "Hide Music" }))
    expect(musicWindows().every((win) => win.minimized)).toBe(true)
    expect(screen.queryByRole("button", { name: "Hide Music" })).toBeNull()

    await user.click(trigger)
    await user.click(await screen.findByRole("button", { name: "Show Music" }))
    expect(musicWindows().every((win) => !win.minimized)).toBe(true)
  })

  it("opens Music from Show Music when no window exists", async () => {
    const user = userEvent.setup()
    useMusicStore.setState({ active: true, currentId: track.id })
    showMusicTray()
    render(<MusicStatus />)
    await user.click(
      screen.getByRole("button", {
        name: `Now playing: ${track.title} by ${track.artist}`,
      })
    )
    await user.click(await screen.findByRole("button", { name: "Show Music" }))
    const musicWindows = Object.values(
      useWindowStore.getState().windows
    ).filter((win) => win.appId === "music")
    expect(musicWindows).toHaveLength(1)
    expect(musicWindows[0]?.minimized).toBe(false)
  })

  it("opens Music from the card cover", async () => {
    const user = userEvent.setup()
    useMusicStore.setState({ active: true, currentId: track.id })
    showMusicTray()
    render(<MusicStatus />)
    await user.click(
      screen.getByRole("button", {
        name: `Now playing: ${track.title} by ${track.artist}`,
      })
    )
    await user.click(screen.getByRole("button", { name: "Open Music" }))
    const musicWindows = Object.values(
      useWindowStore.getState().windows
    ).filter((win) => win.appId === "music")
    expect(musicWindows).toHaveLength(1)
    expect(musicWindows[0]?.minimized).toBe(false)
  })

  it("renders only while Music is active and the tray phase is visible", () => {
    useMusicStore.setState({ active: true, currentId: track.id })
    useOsdUiStore.setState({
      musicTrayPhase: "pendingPlayback",
      mediaOpen: false,
    })
    render(<MusicStatus />)

    const nowPlaying = () =>
      screen.queryByRole("button", { name: /Now playing:/ })
    expect(nowPlaying()).not.toBeInTheDocument()

    act(() => {
      useOsdUiStore.setState({ musicTrayPhase: "waitingOsd", mediaOpen: true })
    })
    expect(nowPlaying()).not.toBeInTheDocument()

    act(() => {
      useOsdUiStore.setState({ musicTrayPhase: "visible", mediaOpen: false })
    })
    expect(nowPlaying()).toBeInTheDocument()

    // Later media OSDs never override an already visible tray phase.
    act(() => {
      useOsdUiStore.setState({ mediaOpen: true })
    })
    expect(nowPlaying()).toBeInTheDocument()

    act(() => {
      useMusicStore.setState({ active: false })
      useOsdUiStore.setState({ musicTrayPhase: "hidden", mediaOpen: false })
    })
    expect(nowPlaying()).not.toBeInTheDocument()
  })

  it("renders nothing when Music is inactive or the track is unknown", () => {
    useMusicStore.setState({ active: false, currentId: track.id })
    const inactive = render(<MusicStatus />)
    expect(inactive.container).toBeEmptyDOMElement()
    inactive.unmount()

    useMusicStore.setState({ active: true, currentId: "missing" })
    const { container } = render(<MusicStatus />)
    expect(container).toBeEmptyDOMElement()
  })

  it("stays in the tray while offline with disabled playback and a notice", async () => {
    const user = userEvent.setup()
    useMusicStore.setState({ active: true, currentId: track.id })
    useMusicPlaybackStore.setState({ status: "playing" })
    showMusicTray()
    useSettingsStore.setState({ wifi: false, wifiNetworkId: null })
    const { container } = render(<MusicStatus />)
    const button = screen.getByRole("button", {
      name: `Now playing: ${track.title} by ${track.artist}`,
    })
    expect(button).toHaveAttribute(
      "title",
      `${track.title} — ${track.artist} · Offline`
    )
    expect(container.querySelector('[data-slot="music-eq"]')).toHaveAttribute(
      "data-playing",
      "false"
    )

    await user.click(button)
    expect(await screen.findByText("Offline · paused")).toBeInTheDocument()
    expect(screen.getAllByText(track.title)).toHaveLength(2)
    expect(
      screen.getByText(
        "Connect to Wi-Fi from Control Center to start playback."
      )
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Previous track" })
    ).toBeDisabled()
    expect(screen.getByRole("button", { name: "Play" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Next track" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Show Music" })).toBeEnabled()
    expect(screen.getByRole("button", { name: "Exit Music" })).toBeEnabled()
    expect(useMusicPlaybackStore.getState().status).toBe("playing")

    act(() => {
      useSettingsStore.setState({ wifi: true, wifiNetworkId: "kyranet" })
    })
    expect(container.querySelector('[data-slot="music-eq"]')).toHaveAttribute(
      "data-playing",
      "true"
    )
    expect(screen.queryByText("Offline · paused")).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Pause" })).toBeEnabled()
  })
})
