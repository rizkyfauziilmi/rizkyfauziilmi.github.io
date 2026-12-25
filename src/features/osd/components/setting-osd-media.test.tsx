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
import { useSettingsStore } from "@/store/settings"

const track = TRACKS[0]

function renderOsd() {
  return render(
    <ThemeProvider defaultTheme="light" disableTransitionOnChange={false}>
      <SettingOsd />
    </ThemeProvider>
  )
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

  it("holds the media card while hovered or focused", () => {
    renderOsd()
    const showMedia = () => {
      act(() => {
        useMusicPlaybackStore.setState({ status: "paused" })
      })
      act(() => {
        useMusicPlaybackStore.setState({ status: "playing" })
      })
    }
    showMedia()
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

    showMedia()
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
    const showMedia = () => {
      act(() => {
        useMusicPlaybackStore.setState({ status: "paused" })
      })
      act(() => {
        useMusicPlaybackStore.setState({ status: "playing" })
      })
    }

    showMedia()
    expect(screen.getByRole("status")).toHaveTextContent(track.title)

    act(() => {
      useSettingsStore.setState({ volume: 42 })
    })
    expect(screen.getByRole("status")).toHaveTextContent("System volume")
    expect(screen.getByText("42%")).toBeInTheDocument()
    expect(screen.queryByText(track.title)).not.toBeInTheDocument()

    // A playback transition while the setting card is active is ignored.
    act(() => {
      useMusicPlaybackStore.setState({ status: "paused" })
    })
    act(() => {
      useMusicPlaybackStore.setState({ status: "playing" })
    })
    expect(screen.getByRole("status")).toHaveTextContent("System volume")

    act(() => {
      vi.advanceTimersByTime(1799)
    })
    expect(screen.getByRole("status")).toBeInTheDocument()
    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(screen.queryByRole("status")).not.toBeInTheDocument()

    // Once the setting card is gone, a fresh playback transition appears.
    showMedia()
    expect(screen.getByRole("status")).toHaveTextContent(track.title)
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

  it("renders nothing for NowPlayingOsd when the track is unknown", () => {
    useMusicStore.setState({ currentId: "missing" })
    const { container } = render(<NowPlayingOsd />)
    expect(container).toBeEmptyDOMElement()
  })
})
