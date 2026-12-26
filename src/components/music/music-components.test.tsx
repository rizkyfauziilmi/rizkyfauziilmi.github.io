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
import { useSettingsStore } from "@/store/settings"
import { useWindowStore } from "@/store/windows"

const engineMock = vi.hoisted(() => ({
  play: vi.fn(),
  pause: vi.fn(),
  seekTo: vi.fn(),
  getCurrentTime: vi.fn(),
  setGain: vi.fn(),
  getGain: vi.fn(() => 1),
  setListeners: vi.fn(),
  dispose: vi.fn(),
  getAudioGraph: vi.fn<
    () => { context: AudioContext; source: AudioNode } | null
  >(() => null),
}))

vi.mock("@/lib/music/engine", () => ({ musicEngine: engineMock }))

const audioMotionMock = vi.hoisted(() => {
  type Bar = { freq: number; value: [number] }
  type AnalyzerOptions = {
    audioCtx: AudioContext
    source: AudioNode
    connectSpeakers?: boolean
    start?: boolean
    useCanvas?: boolean
    mode?: number
    frequencyScale?: string
    minFreq?: number
    maxFreq?: number
    smoothing?: number
    fftSize?: number
    minDecibels?: number
    maxDecibels?: number
    width?: number
    height?: number
    onCanvasDraw?: (instance: { getBars: () => Bar[] }) => void
  }
  let bars: Bar[] = []
  const instances: Array<{
    options: AnalyzerOptions
    getBars: ReturnType<typeof vi.fn<() => Bar[]>>
    destroy: ReturnType<typeof vi.fn>
  }> = []
  const AudioMotionAnalyzer = vi.fn(function (options: AnalyzerOptions) {
    const instance = {
      options,
      getBars: vi.fn<() => Bar[]>(() => bars),
      destroy: vi.fn(),
    }
    instances.push(instance)
    return instance
  })
  return {
    AudioMotionAnalyzer,
    instances,
    setBars(next: Bar[]) {
      bars = next
    },
  }
})

vi.mock("audiomotion-analyzer", () => ({
  AudioMotionAnalyzer: audioMotionMock.AudioMotionAnalyzer,
}))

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

const SPECTRUM_FREQS = [32, 65, 130, 260, 520, 1046, 2093, 4186, 8372, 16744]

function makeSpectrumBars(level: number) {
  return SPECTRUM_FREQS.map((freq) => ({ freq, value: [level] as [number] }))
}

describe("MusicEqualizerBars", () => {
  const graph = {} as { context: AudioContext; source: AudioNode }

  beforeEach(() => {
    vi.clearAllMocks()
    audioMotionMock.instances.length = 0
    audioMotionMock.setBars([])
    engineMock.getAudioGraph.mockReturnValue(null)
    engineMock.getGain.mockReturnValue(1)
  })

  it("drives bars from audioMotion-analyzer frames and cleans up on pause", () => {
    engineMock.getAudioGraph.mockReturnValue(graph)
    audioMotionMock.setBars(makeSpectrumBars(0.5))
    const { container, rerender } = render(
      <MusicEqualizerBars playing className="text-primary" />
    )
    const root = container.querySelector('[data-slot="music-eq"]')
    const bars = root?.querySelectorAll(".music-eq-bar")
    expect(root).toHaveAttribute("data-playing", "true")
    expect(bars).toHaveLength(4)
    expect(engineMock.getAudioGraph).toHaveBeenCalledTimes(1)
    expect(audioMotionMock.AudioMotionAnalyzer).toHaveBeenCalledTimes(1)
    expect(audioMotionMock.instances).toHaveLength(1)

    const instance = audioMotionMock.instances[0]
    expect(instance?.options).toMatchObject({
      audioCtx: graph.context,
      source: graph.source,
      connectSpeakers: false,
      start: true,
      useCanvas: false,
      mode: 8,
      frequencyScale: "log",
      minFreq: 20,
      maxFreq: 12000,
      smoothing: 0.65,
      fftSize: 2048,
      minDecibels: -100,
      maxDecibels: -15,
      width: 64,
      height: 64,
    })
    const drawFrame = () => {
      const current = audioMotionMock.instances[0]
      current?.options.onCanvasDraw?.(current)
    }

    // First snapshot sets the band range while bars stay at the baseline.
    act(drawFrame)
    for (const bar of Array.from(bars ?? [])) {
      expect(bar).toHaveStyle({ transform: "scaleY(0.150)" })
    }

    audioMotionMock.setBars(makeSpectrumBars(0.8))
    act(drawFrame)
    const risen = parseBarScale(bars?.[0])
    expect(risen).toBeGreaterThan(0.3)

    act(drawFrame)
    const higher = parseBarScale(bars?.[0])
    expect(higher).toBeGreaterThan(risen)

    audioMotionMock.setBars(makeSpectrumBars(0.2))
    act(drawFrame)
    expect(parseBarScale(bars?.[0])).toBeLessThan(higher)

    audioMotionMock.setBars([])
    act(drawFrame)
    expect(bars?.[0]).toHaveStyle({ transform: "scaleY(0.150)" })

    rerender(<MusicEqualizerBars playing={false} />)
    expect(root).toHaveAttribute("data-playing", "false")
    expect(bars?.[0]).toHaveStyle({ transform: "scaleY(0.150)" })
    expect(instance?.destroy).toHaveBeenCalledTimes(1)

    // Resuming creates a fresh analyzer instance.
    rerender(<MusicEqualizerBars playing />)
    expect(root).toHaveAttribute("data-playing", "true")
    expect(audioMotionMock.instances).toHaveLength(2)
  })

  it("fades bars out only when volume is muted or near silence", () => {
    engineMock.getAudioGraph.mockReturnValue(graph)
    audioMotionMock.setBars(makeSpectrumBars(0.2))
    const { container } = render(<MusicEqualizerBars playing />)
    const bars = container.querySelectorAll(".music-eq-bar")
    const drawFrame = () => {
      const current = audioMotionMock.instances[0]
      current?.options.onCanvasDraw?.(current)
    }

    act(drawFrame)
    audioMotionMock.setBars(makeSpectrumBars(0.8))
    for (let frame = 0; frame < 10; frame += 1) act(drawFrame)
    const full = parseBarScale(bars[0])
    expect(full).toBeGreaterThan(0.8)

    // Ordinary volume levels keep bars at their normal height.
    engineMock.getGain.mockReturnValue(0.1)
    act(drawFrame)
    expect(parseBarScale(bars[0])).toBeGreaterThan(0.8)

    // Near silence fades the bars down proportionally.
    engineMock.getGain.mockReturnValue(0.01)
    act(drawFrame)
    const quiet = parseBarScale(bars[0])
    expect(quiet).toBeGreaterThan(0.15)
    expect(quiet).toBeLessThan(full * 0.8)

    // Mute snaps every bar back to the baseline.
    engineMock.getGain.mockReturnValue(0)
    act(drawFrame)
    for (const bar of Array.from(bars)) {
      expect(bar).toHaveStyle({ transform: "scaleY(0.150)" })
    }
  })

  it("renders baseline bars when reduced motion is requested", () => {
    engineMock.getAudioGraph.mockReturnValue(graph)
    const matchMedia = vi
      .spyOn(window, "matchMedia")
      .mockReturnValue({ matches: true } as MediaQueryList)
    try {
      const { container } = render(<MusicEqualizerBars playing />)
      const bars = container.querySelectorAll(".music-eq-bar")
      expect(bars).toHaveLength(4)
      expect(bars[0]).toHaveStyle({ transform: "scaleY(0.150)" })
      expect(audioMotionMock.AudioMotionAnalyzer).not.toHaveBeenCalled()
    } finally {
      matchMedia.mockRestore()
    }
  })

  it("keeps baseline bars when no graph or analyzer is available", () => {
    const noGraph = render(<MusicEqualizerBars playing />)
    expect(noGraph.container.querySelectorAll(".music-eq-bar")[0]).toHaveStyle({
      transform: "scaleY(0.150)",
    })
    expect(audioMotionMock.AudioMotionAnalyzer).not.toHaveBeenCalled()
    noGraph.unmount()

    engineMock.getAudioGraph.mockReturnValue(graph)
    audioMotionMock.AudioMotionAnalyzer.mockImplementationOnce(() => {
      throw new Error("no audio context")
    })
    const failed = render(<MusicEqualizerBars playing />)
    expect(failed.container.querySelectorAll(".music-eq-bar")[0]).toHaveStyle({
      transform: "scaleY(0.150)",
    })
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

    await user.click(screen.getByRole("button", { name: "Enable loop" }))
    expect(useMusicStore.getState().repeat).toBe("once")
    expect(screen.getByRole("button", { name: "Loop once" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )
    await user.click(screen.getByRole("button", { name: "Loop once" }))
    expect(useMusicStore.getState().repeat).toBe("full")
    expect(screen.getByRole("button", { name: "Loop full" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )
    await user.click(screen.getByRole("button", { name: "Loop full" }))
    expect(useMusicStore.getState().repeat).toBe("off")
    expect(screen.getByRole("button", { name: "Enable loop" })).toHaveAttribute(
      "aria-pressed",
      "false"
    )

    await user.click(screen.getByRole("button", { name: "Next track" }))
    expect(useMusicStore.getState().currentId).toBe(second.id)

    await user.click(screen.getByRole("button", { name: "Previous track" }))
    expect(useMusicStore.getState().currentId).toBe(track.id)
  })

  it("starts playback when next or previous is pressed while paused", async () => {
    const user = userEvent.setup()
    setupStore()
    render(<MusicTransportControls />)

    await user.click(screen.getByRole("button", { name: "Next track" }))
    expect(useMusicStore.getState().currentId).toBe(second.id)
    expect(engineMock.play).toHaveBeenCalledWith(second.src, 0)
    expect(useMusicPlaybackStore.getState().status).not.toBe("paused")

    engineMock.play.mockClear()
    useMusicPlaybackStore.setState({ status: "paused" })
    await user.click(screen.getByRole("button", { name: "Previous track" }))
    expect(useMusicStore.getState().currentId).toBe(track.id)
    expect(engineMock.play).toHaveBeenCalledWith(track.src, 0)
  })

  it("disables playback controls while offline but keeps modes available", async () => {
    const user = userEvent.setup()
    setupStore()
    useSettingsStore.setState({ wifi: false, wifiNetworkId: null })
    render(<MusicTransportControls />)

    const play = screen.getByRole("button", { name: "Play" })
    expect(play).toBeDisabled()
    expect(play).toHaveAttribute("title", "Connect to Wi-Fi to play")
    expect(
      screen.getByRole("button", { name: "Previous track" })
    ).toBeDisabled()
    expect(screen.getByRole("button", { name: "Next track" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Shuffle" })).toBeEnabled()
    expect(screen.getByRole("button", { name: "Enable loop" })).toBeEnabled()

    await user.click(screen.getByRole("button", { name: "Shuffle" }))
    expect(useMusicStore.getState().shuffle).toBe(true)
    expect(engineMock.play).not.toHaveBeenCalled()

    act(() => {
      useSettingsStore.setState({ wifi: true, wifiNetworkId: "kyranet" })
    })
    expect(screen.getByRole("button", { name: "Play" })).toBeEnabled()
    await user.click(screen.getByRole("button", { name: "Play" }))
    expect(engineMock.play).toHaveBeenCalledWith(track.src, 0)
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
      screen.queryByRole("button", { name: "Enable loop" })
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

  it("stays visible while offline with a notice and disabled playback", () => {
    useSettingsStore.setState({ wifi: false, wifiNetworkId: null })
    const { container } = render(<MusicMediaCard />)

    expect(screen.getByText(track.title)).toBeInTheDocument()
    expect(screen.getByText("Offline · paused")).toBeInTheDocument()
    expect(
      screen.getByText(
        "Connect to Wi-Fi from Control Center to start playback."
      )
    ).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Play" })).toBeDisabled()
    expect(
      screen.getByRole("button", { name: "Previous track" })
    ).toBeDisabled()
    expect(screen.getByRole("button", { name: "Next track" })).toBeDisabled()
    expect(container.querySelector('[data-slot="music-eq"]')).toHaveAttribute(
      "data-playing",
      "false"
    )

    act(() => {
      useSettingsStore.setState({ wifi: true, wifiNetworkId: "kyranet" })
    })
    expect(screen.queryByText("Offline · paused")).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Play" })).toBeEnabled()
  })
})
