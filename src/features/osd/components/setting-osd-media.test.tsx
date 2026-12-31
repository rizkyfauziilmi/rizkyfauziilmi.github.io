// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react"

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

const engineMock = vi.hoisted(() => ({
  play: vi.fn(),
  pause: vi.fn(),
  seekTo: vi.fn(),
  getCurrentTime: vi.fn(),
  setGain: vi.fn(),
  getGain: vi.fn(() => 1),
  setListeners: vi.fn(),
  dispose: vi.fn(),
  getAudioGraph: vi.fn(() => null),
}))

vi.mock("@/lib/music/engine", () => ({ musicEngine: engineMock }))

import { ThemeProvider } from "@/components/theme-provider"
import { NowPlayingOsd } from "@/features/osd/components/now-playing-osd"
import { SettingOsd } from "@/features/osd/components/setting-osd"
import { TRACKS } from "@/lib/music/tracks"
import { useMusicPlaybackStore } from "@/store/music-playback"
import { useMusicStore } from "@/store/music"
import { useOsdUiStore } from "@/store/osd"
import { useSettingsStore } from "@/store/settings"

const track = TRACKS[0]

function renderOsd() {
  return render(
    <ThemeProvider defaultTheme="light" disableTransitionOnChange={false}>
      <SettingOsd />
    </ThemeProvider>
  )
}

function playTrack(index: number) {
  const nextTrack = TRACKS[index]
  act(() => {
    useMusicPlaybackStore.setState({ status: "paused" })
  })
  act(() => {
    useMusicStore.setState({ currentId: nextTrack.id })
  })
  act(() => {
    useMusicPlaybackStore.setState({ status: "loading" })
  })
  act(() => {
    useMusicPlaybackStore.setState({ status: "playing" })
  })
  return nextTrack
}

describe("SettingOsd media card", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
    engineMock.play.mockResolvedValue(undefined)
    useMusicStore.setState({ currentId: track.id })
    useMusicPlaybackStore.setState({
      status: "paused",
      currentTime: 0,
      duration: track.duration,
      error: null,
    })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("shows media on entering playing and hides after 4.5s", () => {
    renderOsd()
    expect(screen.queryByRole("status")).not.toBeInTheDocument()

    act(() => {
      useMusicPlaybackStore.setState({ status: "loading" })
    })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()

    act(() => {
      useMusicPlaybackStore.setState({ status: "playing" })
    })
    expect(screen.getByRole("status")).toHaveTextContent(track.title)
    expect(
      screen.getByText(`${track.artist} · Now Playing`)
    ).toBeInTheDocument()
    expect(
      screen.getByRole("group", { name: "Playback controls" })
    ).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(4499)
    })
    expect(screen.getByRole("status")).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })

  it("dismisses the media card while loading a different track and restarts the timer on playing", () => {
    renderOsd()
    playTrack(0)
    expect(screen.getByRole("status")).toHaveTextContent(track.title)

    act(() => {
      vi.advanceTimersByTime(1000)
    })
    act(() => {
      useMusicStore.setState({ currentId: TRACKS[1].id })
      useMusicPlaybackStore.setState({ status: "loading" })
    })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(2000)
    })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()

    act(() => {
      useMusicPlaybackStore.setState({ status: "playing" })
    })
    expect(screen.getByRole("status")).toHaveTextContent(TRACKS[1].title)

    act(() => {
      vi.advanceTimersByTime(4499)
    })
    expect(screen.getByRole("status")).toBeInTheDocument()
    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })

  it("clears a hovered media card on loading and does not keep the next card held", () => {
    renderOsd()
    playTrack(0)
    fireEvent.pointerEnter(screen.getByRole("status"))

    act(() => {
      useMusicStore.setState({ currentId: TRACKS[1].id })
      useMusicPlaybackStore.setState({ status: "loading" })
    })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()

    act(() => {
      useMusicPlaybackStore.setState({ status: "playing" })
    })
    expect(screen.getByRole("status")).toHaveTextContent(TRACKS[1].title)

    act(() => {
      vi.advanceTimersByTime(4500)
    })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })

  it("keeps a setting card visible when playback enters loading", () => {
    renderOsd()
    act(() => {
      useSettingsStore.setState({ volume: 42 })
    })
    expect(screen.getByRole("status")).toHaveTextContent("System volume")

    act(() => {
      useMusicPlaybackStore.setState({ status: "loading" })
    })
    expect(screen.getByRole("status")).toHaveTextContent("System volume")
    expect(screen.getByText("42%")).toBeInTheDocument()
  })

  it("dismisses the media card when resuming the same track enters loading", () => {
    renderOsd()
    playTrack(0)
    expect(screen.getByRole("status")).toHaveTextContent(track.title)

    act(() => {
      useMusicPlaybackStore.setState({ status: "paused" })
    })
    act(() => {
      useMusicPlaybackStore.setState({ status: "loading" })
    })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()

    act(() => {
      useMusicPlaybackStore.setState({ status: "playing" })
    })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })

  it("does not re-show the media card when resuming the same track", () => {
    renderOsd()
    playTrack(0)
    expect(screen.getByRole("status")).toHaveTextContent(track.title)

    act(() => {
      vi.advanceTimersByTime(4500)
    })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()

    act(() => {
      useMusicPlaybackStore.setState({ status: "paused" })
    })
    act(() => {
      useMusicPlaybackStore.setState({ status: "loading" })
    })
    act(() => {
      useMusicPlaybackStore.setState({ status: "playing" })
    })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })

  it("shows the media card when starting playback on a different track", () => {
    renderOsd()
    playTrack(1)
    expect(screen.getByRole("status")).toHaveTextContent(TRACKS[1].title)

    act(() => {
      vi.advanceTimersByTime(4500)
    })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()

    // Selecting another track while paused waits for playback to start.
    act(() => {
      useMusicPlaybackStore.setState({ status: "paused" })
    })
    act(() => {
      useMusicStore.setState({ currentId: TRACKS[2].id })
    })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()

    act(() => {
      useMusicPlaybackStore.setState({ status: "loading" })
    })
    act(() => {
      useMusicPlaybackStore.setState({ status: "playing" })
    })
    expect(screen.getByRole("status")).toHaveTextContent(TRACKS[2].title)
  })

  it("holds the media card while hovered or focused", () => {
    renderOsd()
    playTrack(0)
    const status = screen.getByRole("status")

    fireEvent.pointerEnter(status)
    act(() => {
      vi.advanceTimersByTime(20_000)
    })
    expect(screen.getByRole("status")).toBeInTheDocument()

    fireEvent.pointerLeave(status)
    act(() => {
      vi.advanceTimersByTime(4499)
    })
    expect(screen.getByRole("status")).toBeInTheDocument()
    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()

    playTrack(1)
    const pauseButton = screen.getByRole("button", { name: "Pause" })
    fireEvent.focus(pauseButton)
    act(() => {
      vi.advanceTimersByTime(20_000)
    })
    expect(screen.getByRole("status")).toBeInTheDocument()

    // Blurring into a child keeps the hold; blurring outside releases it.
    fireEvent.blur(pauseButton, { relatedTarget: screen.getByRole("status") })
    act(() => {
      vi.advanceTimersByTime(20_000)
    })
    expect(screen.getByRole("status")).toBeInTheDocument()

    fireEvent.blur(pauseButton, { relatedTarget: document.body })
    fireEvent.blur(screen.getByRole("status"), { relatedTarget: null })
    act(() => {
      vi.advanceTimersByTime(4500)
    })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })

  it("lets setting events replace media and suppresses media during them", () => {
    renderOsd()
    playTrack(0)
    expect(screen.getByRole("status")).toHaveTextContent(track.title)

    act(() => {
      useSettingsStore.setState({ volume: 42 })
    })
    expect(screen.getByRole("status")).toHaveTextContent("System volume")
    expect(screen.getByText("42%")).toBeInTheDocument()
    expect(screen.queryByText(track.title)).not.toBeInTheDocument()

    // A new track starting while the setting card is active is ignored.
    playTrack(1)
    expect(screen.getByRole("status")).toHaveTextContent("System volume")

    act(() => {
      vi.advanceTimersByTime(1799)
    })
    expect(screen.getByRole("status")).toBeInTheDocument()
    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()

    // The suppressed track does not surface later when resumed.
    act(() => {
      useMusicPlaybackStore.setState({ status: "paused" })
    })
    act(() => {
      useMusicPlaybackStore.setState({ status: "playing" })
    })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()

    // Once the setting card is gone, a different track still appears.
    playTrack(2)
    expect(screen.getByRole("status")).toHaveTextContent(TRACKS[2].title)
  })

  it("acts on media transport controls and ignores repeated playing snapshots", async () => {
    renderOsd()
    act(() => {
      useMusicPlaybackStore.setState({ status: "playing" })
    })
    expect(screen.getByRole("status")).toBeInTheDocument()

    // Re-setting to playing does not create a new media OSD.
    act(() => {
      useMusicPlaybackStore.setState({ status: "playing" })
    })

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Pause" }))
    })
    expect(engineMock.pause).toHaveBeenCalled()
    expect(useMusicPlaybackStore.getState().status).toBe("paused")
  })

  it("gates the music tray on the first playback OSD of each active episode", () => {
    const { unmount } = renderOsd()
    const phase = () => useOsdUiStore.getState().musicTrayPhase
    expect(phase()).toBe("hidden")

    // Opening Music alone only arms the episode; the tray stays hidden.
    act(() => {
      useMusicStore.setState({ active: true })
    })
    expect(phase()).toBe("pendingPlayback")
    expect(useOsdUiStore.getState().mediaOpen).toBe(false)

    playTrack(0)
    expect(useOsdUiStore.getState().mediaOpen).toBe(true)
    expect(phase()).toBe("waitingOsd")

    fireEvent.pointerEnter(screen.getByRole("status"))
    act(() => {
      vi.advanceTimersByTime(10_000)
    })
    expect(phase()).toBe("waitingOsd")

    fireEvent.pointerLeave(screen.getByRole("status"))
    act(() => {
      vi.advanceTimersByTime(4499)
    })
    expect(phase()).toBe("waitingOsd")
    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(useOsdUiStore.getState().mediaOpen).toBe(false)
    expect(phase()).toBe("visible")

    // Later playback OSDs do not hide an already revealed tray.
    playTrack(1)
    expect(useOsdUiStore.getState().mediaOpen).toBe(true)
    expect(phase()).toBe("visible")
    act(() => {
      vi.advanceTimersByTime(4500)
    })
    expect(useOsdUiStore.getState().mediaOpen).toBe(false)
    expect(phase()).toBe("visible")

    // Deactivation resets the gate for the next active episode.
    act(() => {
      useMusicStore.setState({ active: false })
    })
    expect(phase()).toBe("hidden")
    act(() => {
      useMusicStore.setState({ active: true })
    })
    expect(phase()).toBe("pendingPlayback")
    playTrack(2)
    expect(useOsdUiStore.getState().mediaOpen).toBe(true)
    expect(phase()).toBe("waitingOsd")

    // A setting card replacing media ends the media OSD and reveals the tray.
    act(() => {
      useSettingsStore.setState({ volume: 42 })
    })
    expect(useOsdUiStore.getState().mediaOpen).toBe(false)
    expect(phase()).toBe("visible")

    unmount()
    expect(useOsdUiStore.getState().mediaOpen).toBe(false)
  })

  it("shows Now Playing again when a new active episode starts the same track", () => {
    renderOsd()
    const phase = () => useOsdUiStore.getState().musicTrayPhase

    act(() => {
      useMusicStore.setState({ active: true })
    })
    playTrack(0)
    expect(screen.getByRole("status")).toHaveTextContent(track.title)
    act(() => {
      vi.advanceTimersByTime(4500)
    })
    expect(phase()).toBe("visible")

    // Exiting Music ends the episode; starting it again via Space or any
    // transport must announce the same track before the tray reveals.
    act(() => {
      useMusicStore.setState({ active: false })
    })
    expect(phase()).toBe("hidden")
    act(() => {
      useMusicStore.setState({ active: true })
    })
    playTrack(0)
    expect(screen.getByRole("status")).toHaveTextContent(track.title)
    expect(phase()).toBe("waitingOsd")
    act(() => {
      vi.advanceTimersByTime(4500)
    })
    expect(phase()).toBe("visible")
  })

  it("reveals the music tray on playback start when no media OSD is shown", () => {
    renderOsd()
    const phase = () => useOsdUiStore.getState().musicTrayPhase

    act(() => {
      useMusicStore.setState({ active: true })
      useSettingsStore.getState().setOsdEventEnabled("media", false)
    })
    expect(phase()).toBe("pendingPlayback")

    playTrack(0)
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
    expect(phase()).toBe("visible")

    // A setting card can also suppress the first media OSD of an episode.
    act(() => {
      useMusicStore.setState({ active: false })
    })
    act(() => {
      useMusicStore.setState({ active: true })
      useSettingsStore.getState().setOsdEventEnabled("media", true)
    })
    expect(phase()).toBe("pendingPlayback")
    act(() => {
      useSettingsStore.setState({ volume: 42 })
    })
    expect(screen.getByRole("status")).toHaveTextContent("System volume")
    playTrack(1)
    expect(screen.getByRole("status")).toHaveTextContent("System volume")
    expect(phase()).toBe("visible")
  })

  it("respects the media preference and marks suppressed tracks as seen", () => {
    renderOsd()
    act(() => {
      useSettingsStore.getState().setOsdEventEnabled("media", false)
    })

    playTrack(0)
    expect(screen.queryByRole("status")).not.toBeInTheDocument()

    act(() => {
      useSettingsStore.getState().setOsdEventEnabled("media", true)
      useMusicPlaybackStore.setState({ status: "paused" })
    })
    act(() => {
      useMusicPlaybackStore.setState({ status: "playing" })
    })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()

    playTrack(1)
    expect(screen.getByRole("status")).toHaveTextContent(TRACKS[1].title)
  })

  it("suppresses media when the master switch is off and dismisses it when disabled", () => {
    renderOsd()
    playTrack(0)
    expect(screen.getByRole("status")).toHaveTextContent(track.title)

    act(() => {
      useSettingsStore.getState().setOsdEnabled(false)
    })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()

    playTrack(1)
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  })

  it("shows Music player volume only while Music is active and respects preferences", () => {
    renderOsd()

    act(() => {
      useMusicStore.setState({ playerVolume: 40 })
    })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()

    act(() => {
      useMusicStore.setState({ active: true })
    })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()

    act(() => {
      useMusicStore.setState({ playerVolume: 45 })
    })
    expect(screen.getByRole("status")).toHaveTextContent("Music volume")
    expect(screen.getByText("45%")).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(1000)
      useMusicStore.setState({ playerVolume: 50 })
    })
    expect(screen.getByText("50%")).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(1799)
    })
    expect(screen.getByRole("status")).toBeInTheDocument()
    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()

    act(() => {
      useSettingsStore.getState().setOsdEventEnabled("musicVolume", false)
      useMusicStore.setState({ playerVolume: 60 })
    })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()

    act(() => {
      useSettingsStore.getState().setOsdEventEnabled("musicVolume", true)
      useMusicStore.setState({ playerVolume: 70 })
    })
    expect(screen.getByText("70%")).toBeInTheDocument()
  })

  it("renders nothing for NowPlayingOsd when the track is unknown", () => {
    useMusicStore.setState({ currentId: "missing" })
    const { container } = render(<NowPlayingOsd />)
    expect(container).toBeEmptyDOMElement()
  })
})
