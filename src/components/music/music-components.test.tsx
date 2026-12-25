// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { MusicArtwork } from "@/components/music/music-artwork"
import { MusicEqualizerBars } from "@/components/music/music-equalizer-bars"
import { MusicMediaCard } from "@/components/music/music-media-card"
import { MusicSeekSlider } from "@/components/music/music-seek-slider"
import { MusicTransportControls } from "@/components/music/music-transport-controls"
import { TRACKS } from "@/lib/music/tracks"
import { useMusicPlaybackStore } from "@/store/music-playback"
import { useMusicStore } from "@/store/music"
import { useWindowStore } from "@/store/windows"

const engineMock = vi.hoisted(() => ({
  play: vi.fn(),
  pause: vi.fn(),
  seekTo: vi.fn(),
  getCurrentTime: vi.fn(),
  setGain: vi.fn(),
  setListeners: vi.fn(),
  dispose: vi.fn(),
  readSpectrum: vi.fn<() => number[] | null>(() => null),
}))

vi.mock("@/lib/music/engine", () => ({ musicEngine: engineMock }))

const track = TRACKS[0]
const second = TRACKS[1]

describe("MusicArtwork", () => {
  it("exposes an accessible image label unless decorative", () => {
    const { rerender } = render(<MusicArtwork track={track} />)
    expect(
      screen.getByRole("img", { name: `Cover art for ${track.title}` })
    ).toBeInTheDocument()
    expect(screen.getByText(track.mood)).toBeInTheDocument()

    rerender(<MusicArtwork track={track} decorative />)
    expect(screen.queryByRole("img")).not.toBeInTheDocument()
  })
})

function parseBarScale(bar: Element | null | undefined): number {
  const transform = (bar as HTMLElement | null)?.style.transform ?? ""
  const match = /scaleY\(([^)]+)\)/.exec(transform)
  return Number(match?.[1] ?? Number.NaN)
}

describe("MusicEqualizerBars", () => {
  it("starts from the bottom and rises and falls with live spectrum frames", () => {
    let frameCallback: FrameRequestCallback | null = null
    const raf = vi
      .spyOn(window, "requestAnimationFrame")
      .mockImplementation((callback) => {
        frameCallback = callback
        return 1
      })
    const cancelRaf = vi
      .spyOn(window, "cancelAnimationFrame")
      .mockImplementation(() => undefined)
    engineMock.readSpectrum.mockReturnValue([0.5, 0.5, 0.5, 0.5])
    try {
      const { container, rerender } = render(
        <MusicEqualizerBars playing className="text-primary" />
      )
      const root = container.querySelector('[data-slot="music-eq"]')
      const bars = root?.querySelectorAll(".music-eq-bar")
      expect(root).toHaveAttribute("data-playing", "true")
      expect(bars).toHaveLength(4)
      expect(engineMock.readSpectrum).toHaveBeenCalledWith(4)
      // First snapshot sets the band range while bars stay at the baseline.
      for (const bar of Array.from(bars ?? [])) {
        expect(bar).toHaveStyle({ transform: "scaleY(0.150)" })
      }

      engineMock.readSpectrum.mockReturnValue([0.8, 0.8, 0.8, 0.8])
      act(() => {
        frameCallback?.(16)
      })
      const risen = parseBarScale(bars?.[0])
      expect(risen).toBeGreaterThan(0.3)

      act(() => {
        frameCallback?.(32)
      })
      const higher = parseBarScale(bars?.[0])
      expect(higher).toBeGreaterThan(risen)

      engineMock.readSpectrum.mockReturnValue([0.2, 0.2, 0.2, 0.2])
      act(() => {
        frameCallback?.(48)
      })
      expect(parseBarScale(bars?.[0])).toBeLessThan(higher)

      rerender(<MusicEqualizerBars playing={false} />)
      expect(root).toHaveAttribute("data-playing", "false")
      expect(bars?.[0]).toHaveStyle({ transform: "scaleY(0.150)" })
      expect(cancelRaf).toHaveBeenCalled()
    } finally {
      engineMock.readSpectrum.mockReturnValue(null)
      raf.mockRestore()
      cancelRaf.mockRestore()
    }
  })

  it("renders a single baseline frame when reduced motion is requested", () => {
    const raf = vi
      .spyOn(window, "requestAnimationFrame")
      .mockImplementation(() => 1)
    const matchMedia = vi
      .spyOn(window, "matchMedia")
      .mockReturnValue({ matches: true } as MediaQueryList)
    engineMock.readSpectrum.mockReturnValue([0.5, 0.5, 0.5, 0.5])
    try {
      const { container } = render(<MusicEqualizerBars playing />)
      const bars = container.querySelectorAll(".music-eq-bar")
      expect(bars).toHaveLength(4)
      expect(bars[0]).toHaveStyle({ transform: "scaleY(0.150)" })
      expect(engineMock.readSpectrum).toHaveBeenCalledTimes(1)
      expect(raf).not.toHaveBeenCalled()
    } finally {
      engineMock.readSpectrum.mockReturnValue(null)
      raf.mockRestore()
      matchMedia.mockRestore()
    }
  })

  it("renders baseline bars when no spectrum is available", () => {
    engineMock.readSpectrum.mockReturnValue(null)
    const { container } = render(<MusicEqualizerBars playing />)
    const bars = container.querySelectorAll(".music-eq-bar")
    expect(bars).toHaveLength(4)
    expect(bars[0]).toHaveStyle({ transform: "scaleY(0.150)" })
  })
})

describe("MusicTransportControls", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    engineMock.play.mockResolvedValue(undefined)
  })

  const setupStore = () => {
    useMusicStore.setState({
      queue: [track.id, second.id],
      currentId: track.id,
      shuffle: false,
      repeat: "off",
    })
    useMusicPlaybackStore.setState({
      status: "paused",
      currentTime: 0,
      duration: track.duration,
    })
  }

  it("wires transport buttons and cycles shuffle/repeat", async () => {
    const user = userEvent.setup()
    setupStore()
    render(<MusicTransportControls />)

    await user.click(screen.getByRole("button", { name: "Play" }))
    expect(engineMock.play).toHaveBeenCalledWith(track.src, 0)

    await user.click(screen.getByRole("button", { name: "Shuffle" }))
    expect(useMusicStore.getState().shuffle).toBe(true)
    expect(screen.getByRole("button", { name: "Shuffle" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )

    await user.click(screen.getByRole("button", { name: "Enable repeat" }))
    expect(useMusicStore.getState().repeat).toBe("all")
    await user.click(screen.getByRole("button", { name: "Repeat all" }))
    expect(useMusicStore.getState().repeat).toBe("one")
    expect(screen.getByRole("button", { name: "Repeat one" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )

    await user.click(screen.getByRole("button", { name: "Next track" }))
    expect(useMusicStore.getState().currentId).toBe(second.id)

    await user.click(screen.getByRole("button", { name: "Previous track" }))
    expect(useMusicStore.getState().currentId).toBe(track.id)
  })

  it("shows pause/loading states and hides modes when requested", async () => {
    const user = userEvent.setup()
    setupStore()
    const { rerender, container } = render(
      <MusicTransportControls size="sm" showModes={false} />
    )
    expect(
      screen.queryByRole("button", { name: "Shuffle" })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Enable repeat" })
    ).not.toBeInTheDocument()

    useMusicPlaybackStore.setState({ status: "loading" })
    rerender(<MusicTransportControls size="sm" showModes={false} />)
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument()
    expect(container.querySelector(".lucide-loader-circle")).not.toBeNull()

    useMusicPlaybackStore.setState({ status: "playing" })
    rerender(<MusicTransportControls size="lg" showModes={false} />)
    await user.click(screen.getByRole("button", { name: "Pause" }))
    expect(engineMock.pause).toHaveBeenCalled()
    expect(useMusicPlaybackStore.getState().status).toBe("paused")

    rerender(<MusicTransportControls size="default" showModes={false} />)
    expect(
      screen.getByRole("group", { name: "Playback controls" })
    ).toBeInTheDocument()
  })
})

describe("MusicSeekSlider", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useMusicStore.setState({
      queue: [track.id, second.id],
      currentId: track.id,
      position: 0,
    })
    useMusicPlaybackStore.setState({
      status: "paused",
      currentTime: 12,
      duration: 200,
    })
  })

  it("shows current and total time and commits slider seeks", () => {
    const { container } = render(<MusicSeekSlider />)
    expect(screen.getByText("0:12")).toBeInTheDocument()
    expect(screen.getByText("3:20")).toBeInTheDocument()

    const input = container.querySelector('input[type="range"]')
    expect(input).not.toBeNull()
    fireEvent.change(input as HTMLInputElement, { target: { value: "95" } })
    expect(engineMock.seekTo).toHaveBeenCalledWith(95)
    expect(useMusicPlaybackStore.getState().currentTime).toBe(95)
    expect(useMusicStore.getState().position).toBe(95)
  })

  it("clamps out-of-range and invalid values and hides times", () => {
    const { container } = render(<MusicSeekSlider showTimes={false} />)
    expect(screen.queryByText("0:12")).not.toBeInTheDocument()

    const input = container.querySelector(
      'input[type="range"]'
    ) as HTMLInputElement
    fireEvent.change(input, { target: { value: "9999" } })
    expect(engineMock.seekTo).toHaveBeenLastCalledWith(track.duration)

    act(() => {
      useMusicPlaybackStore.setState({ duration: 0 })
      useMusicStore.setState({ currentId: "missing" })
    })
    const fallback = render(<MusicSeekSlider />)
    expect(screen.getAllByText("0:01").length).toBeGreaterThan(0)
    const fallbackInput = fallback.container.querySelector(
      'input[type="range"]'
    ) as HTMLInputElement
    const calls = engineMock.seekTo.mock.calls.length
    fireEvent.change(fallbackInput, { target: { value: "0.5" } })
    expect(engineMock.seekTo).toHaveBeenCalledTimes(calls)
  })

  it("uses the track duration while playback metadata is unavailable", () => {
    act(() => {
      useMusicPlaybackStore.setState({ duration: 0, currentTime: 0 })
    })
    render(<MusicSeekSlider />)
    expect(screen.getByText("3:14")).toBeInTheDocument()
  })

  it("falls back to zero for non-finite playback positions", () => {
    act(() => {
      useMusicPlaybackStore.setState({ currentTime: Number.NaN, duration: 200 })
    })
    render(<MusicSeekSlider />)
    expect(screen.getByText("0:00")).toBeInTheDocument()
  })
})

describe("MusicMediaCard", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    engineMock.play.mockResolvedValue(undefined)
    useMusicStore.setState({
      active: true,
      queue: [track.id, second.id],
      currentId: track.id,
    })
    useMusicPlaybackStore.setState({
      status: "paused",
      currentTime: 15,
      duration: 0,
    })
  })

  it("renders the active track, seeks, and opens the Music window", async () => {
    const user = userEvent.setup()
    const openOrFocusApp = vi.fn()
    useWindowStore.setState({ openOrFocusApp } as never)
    render(<MusicMediaCard />)

    expect(screen.getByText(track.title)).toBeInTheDocument()
    expect(
      screen.getByText(`${track.artist} · ${track.mood}`)
    ).toBeInTheDocument()
    expect(screen.getByText("0:15 / 3:14")).toBeInTheDocument()

    const openButtons = screen.getAllByRole("button", { name: "Open Music" })
    expect(openButtons).toHaveLength(1)
    await user.click(openButtons[0] as HTMLElement)
    expect(openOrFocusApp).toHaveBeenCalledTimes(1)
    expect(openOrFocusApp).toHaveBeenCalledWith("music")

    await user.click(screen.getByRole("button", { name: "Play" }))
    await waitFor(() => expect(engineMock.play).toHaveBeenCalled())
  })

  it("returns nothing when Music is inactive or the track is unknown", () => {
    useMusicStore.setState({ active: false })
    const inactive = render(<MusicMediaCard />)
    expect(inactive.container).toBeEmptyDOMElement()
    inactive.unmount()

    useMusicStore.setState({ active: true, currentId: "missing" })
    const { container } = render(<MusicMediaCard />)
    expect(container).toBeEmptyDOMElement()
  })
})
