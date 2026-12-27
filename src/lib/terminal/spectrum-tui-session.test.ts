import {
  SpectrumTuiSession,
  type SpectrumTuiMusic,
  type SpectrumTuiSessionOptions,
} from "@/lib/terminal/spectrum-tui-session"
import {
  SPECTRUM_TUI_ENTER,
  SPECTRUM_TUI_LEAVE,
  SPECTRUM_TUI_OFFLINE_MESSAGE,
  spectrumTuiBarCount,
} from "@/lib/terminal/spectrum-tui"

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
  maxFPS?: number
  width?: number
  height?: number
  onCanvasDraw?: (instance: AnalyzerInstance) => void
}
type AnalyzerInstance = {
  options: AnalyzerOptions
  getBars: () => Bar[]
  destroy: ReturnType<typeof vi.fn>
}

const audioMotionMock = vi.hoisted(() => {
  let bars: Bar[] = []
  let failNext = false
  const instances: AnalyzerInstance[] = []
  const AudioMotionAnalyzer = vi.fn(function (options: AnalyzerOptions) {
    if (failNext) {
      failNext = false
      throw new Error("no audio context")
    }
    const instance: AnalyzerInstance = {
      options,
      getBars: vi.fn(() => bars),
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
    failNext() {
      failNext = true
    },
  }
})

vi.mock("audiomotion-analyzer", () => ({
  AudioMotionAnalyzer: audioMotionMock.AudioMotionAnalyzer,
}))

const ESC = String.fromCharCode(27)
const ANSI_PATTERN = new RegExp(`${ESC}\\[[0-9;?]*[A-Za-z]`, "g")

function stripAnsi(value: string): string {
  return value.replace(ANSI_PATTERN, "")
}

function makeBars(level: number): Bar[] {
  return [32, 65, 130, 260, 520, 1046, 2093, 4186, 8372, 16744].map((freq) => ({
    freq,
    value: [level] as [number],
  }))
}

function makeTrackMusic(
  overrides: Partial<SpectrumTuiMusic> = {}
): SpectrumTuiMusic {
  return {
    active: true,
    wifiConnected: true,
    status: "playing",
    currentTime: 42,
    duration: 135,
    playerVolume: 80,
    repeat: "off",
    shuffle: false,
    track: {
      title: "Midnight Study",
      artist: "HoliznaCC0",
      duration: 135,
    },
    ...overrides,
  }
}

function makeHarness(
  options: {
    music?: SpectrumTuiMusic
    graph?: { context: AudioContext; source: AudioNode } | null
    reduced?: boolean
    auto?: boolean
  } = {}
) {
  const state = {
    size: { cols: 80, rows: 24 },
    graph: options.graph ?? null,
    gain: 1,
    music: options.music ?? {
      active: false,
      wifiConnected: true,
      status: "paused" as const,
      currentTime: 0,
      duration: 0,
      playerVolume: 80,
      repeat: "off" as const,
      shuffle: false,
      track: null,
    },
    reduced: options.reduced ?? false,
  }
  const listeners = new Set<() => void>()
  const writes: Array<{ data: string; callback?: () => void }> = []
  let auto = options.auto ?? true
  const write = vi.fn((data: string, callback?: () => void) => {
    writes.push({ data, callback })
    if (auto) callback?.()
  })
  const unsubscribe = vi.fn()
  const subscribe = vi.fn((listener: () => void) => {
    listeners.add(listener)
    return () => {
      unsubscribe()
      listeners.delete(listener)
    }
  })
  const onControl = vi.fn()
  const onExit = vi.fn()
  const sessionOptions: SpectrumTuiSessionOptions = {
    write,
    getSize: () => ({ ...state.size }),
    getAudioGraph: () => state.graph,
    getGain: () => state.gain,
    getMusic: () => state.music,
    isReducedMotion: () => state.reduced,
    subscribe,
    onControl,
    onExit,
  }
  const session = new SpectrumTuiSession(sessionOptions)
  const emit = () => {
    for (const listener of [...listeners]) listener()
  }
  const data = () => writes.map((entry) => entry.data).join("")
  const lastPlain = () => stripAnsi(writes.at(-1)?.data ?? "")
  const clearWrites = () => {
    writes.length = 0
  }
  const setAuto = (value: boolean) => {
    auto = value
  }
  return {
    session,
    state,
    writes,
    write,
    subscribe,
    unsubscribe,
    onControl,
    onExit,
    emit,
    data,
    lastPlain,
    clearWrites,
    setAuto,
  }
}

function graph(
  context: AudioContext = {} as AudioContext,
  source: AudioNode = {} as AudioNode
) {
  return { context, source }
}

function drawCurrent(instance = audioMotionMock.instances.at(-1)) {
  instance?.options.onCanvasDraw?.(instance)
}

describe("SpectrumTuiSession", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    audioMotionMock.instances.length = 0
    audioMotionMock.setBars([])
  })

  it("starts idle, ignores input until exit, and restores the screen on quit", () => {
    const harness = makeHarness()
    const { session, onExit, unsubscribe } = harness

    // Inactive calls are harmless.
    session.handleInput("q")
    session.resize()
    session.exit()
    session.dispose()

    session.start()
    session.start()
    expect(harness.subscribe).toHaveBeenCalledTimes(1)
    expect(harness.write.mock.calls[0]?.[0]).toBe(SPECTRUM_TUI_ENTER)
    expect(harness.data()).toContain("KSE AUDIO SPECTRUM")
    expect(harness.data()).toContain("IDLE")
    expect(harness.data()).toContain("No audio playing")
    expect(audioMotionMock.instances).toHaveLength(0)

    const writeCount = harness.writes.length
    session.handleInput("x")
    session.handleInput("\x1b[Z")
    expect(harness.onControl).not.toHaveBeenCalled()
    expect(harness.writes).toHaveLength(writeCount)
    expect(onExit).not.toHaveBeenCalled()

    session.handleInput("q")
    expect(harness.writes.at(-1)?.data).toBe(SPECTRUM_TUI_LEAVE)
    expect(unsubscribe).toHaveBeenCalledTimes(1)
    expect(onExit).toHaveBeenCalledTimes(1)

    session.handleInput("q")
    session.exit()
    expect(onExit).toHaveBeenCalledTimes(1)
    expect(
      harness.writes.filter((w) => w.data === SPECTRUM_TUI_LEAVE)
    ).toHaveLength(1)
  })

  it("dispatches media controls and shows player state in the footer", () => {
    const harness = makeHarness({
      music: makeTrackMusic({
        playerVolume: 85,
        repeat: "full",
        shuffle: true,
      }),
      graph: graph(),
    })
    const { session, onControl } = harness
    session.start()
    expect(harness.data()).toContain("vol 85% · repeat full · shuffle on")

    const cases: Array<[string, string]> = [
      [" ", "toggle-play"],
      ["n", "next"],
      ["p", "previous"],
      ["\x1b[D", "seek-backward"],
      ["\x1b[C", "seek-forward"],
      ["\x1b[B", "volume-down"],
      ["\x1b[A", "volume-up"],
      ["r", "cycle-repeat"],
      ["s", "toggle-shuffle"],
    ]
    for (const [key, action] of cases) {
      session.handleInput(key)
      expect(onControl).toHaveBeenLastCalledWith(action)
    }
    expect(onControl).toHaveBeenCalledTimes(cases.length)

    session.handleInput("q")
    expect(onControl).toHaveBeenCalledTimes(cases.length)
    expect(harness.onExit).toHaveBeenCalledTimes(1)
  })

  it("blocks playback controls offline with feedback and resumes after reconnect", () => {
    const harness = makeHarness({
      music: makeTrackMusic({
        wifiConnected: false,
        status: "paused",
        currentTime: 12,
      }),
      graph: graph(),
    })
    const { session, state, onControl, onExit } = harness
    session.start()

    expect(audioMotionMock.instances).toHaveLength(0)
    expect(stripAnsi(harness.data())).toContain("OFFLINE")
    expect(stripAnsi(harness.data())).toContain("Midnight Study")
    expect(stripAnsi(harness.data())).toContain(
      "Wi-Fi offline — playback unavailable"
    )

    for (const key of [" ", "n", "p", "\x1b[D", "\x1b[C"]) {
      session.handleInput(key)
    }
    expect(onControl).not.toHaveBeenCalled()
    expect(stripAnsi(harness.data())).toContain(SPECTRUM_TUI_OFFLINE_MESSAGE)

    // Volume, mode, and shuffle changes remain available while offline.
    for (const [key, action] of [
      ["\x1b[A", "volume-up"],
      ["\x1b[B", "volume-down"],
      ["r", "cycle-repeat"],
      ["s", "toggle-shuffle"],
    ] as const) {
      session.handleInput(key)
      expect(onControl).toHaveBeenLastCalledWith(action)
    }

    // Reconnecting clears the offline state and re-enables playback controls.
    state.music = makeTrackMusic({ status: "paused" })
    harness.emit()
    expect(audioMotionMock.instances).toHaveLength(1)
    expect(harness.lastPlain()).toContain("PAUSED")
    session.handleInput(" ")
    expect(onControl).toHaveBeenLastCalledWith("toggle-play")

    // Quitting remains available offline as well.
    state.music = { ...state.music, wifiConnected: false }
    harness.emit()
    session.handleInput("q")
    expect(onExit).toHaveBeenCalledTimes(1)
  })

  it("shows an offline idle prompt when no track is active", () => {
    const harness = makeHarness({
      music: {
        active: false,
        wifiConnected: false,
        status: "paused",
        currentTime: 0,
        duration: 0,
        playerVolume: 80,
        repeat: "off",
        shuffle: false,
        track: null,
      },
    })
    harness.session.start()
    expect(stripAnsi(harness.data())).toContain("OFFLINE")
    expect(stripAnsi(harness.data())).toContain(
      "Wi-Fi offline — playback unavailable."
    )
  })

  it("attaches headless audioMotion, reacts to pause, mute, and track changes", () => {
    const activeGraph = graph()
    const harness = makeHarness({
      music: makeTrackMusic(),
      graph: activeGraph,
    })
    const { session, state } = harness
    session.start()

    expect(audioMotionMock.instances).toHaveLength(1)
    const instance = audioMotionMock.instances[0]
    expect(instance?.options).toMatchObject({
      audioCtx: activeGraph.context,
      source: activeGraph.source,
      connectSpeakers: false,
      start: true,
      useCanvas: false,
      mode: 4,
      frequencyScale: "log",
      minFreq: 20,
      maxFreq: 12000,
      smoothing: 0.6,
      fftSize: 2048,
      minDecibels: -100,
      maxDecibels: -15,
      maxFPS: 30,
      width: 64,
      height: 64,
    })
    expect(harness.data()).toContain("PLAYING")
    expect(harness.data()).toContain("Midnight Study")
    expect(harness.data()).toContain("0:42 / 2:15")

    // The first snapshot sets the adaptive range, then louder audio raises bars.
    audioMotionMock.setBars(makeBars(0.2))
    drawCurrent(instance)
    audioMotionMock.setBars(makeBars(0.9))
    harness.clearWrites()
    drawCurrent(instance)
    expect(harness.writes.length).toBe(1)
    for (let frame = 0; frame < 6; frame += 1) drawCurrent(instance)
    expect(harness.data()).toMatch(/[█▆▇]/)
    expect(harness.data()).toContain("\x1b[1;35m")

    // Muting scales bars back to the baseline without detaching the analyzer.
    state.gain = 0
    harness.clearWrites()
    drawCurrent(instance)
    expect(harness.write).toHaveBeenCalled()
    expect(instance?.destroy).not.toHaveBeenCalled()

    // Paused audio feeds zeros so bars glide down, then rise again on resume.
    state.gain = 1
    state.music = { ...state.music, status: "paused" }
    harness.emit()
    expect(harness.lastPlain()).toContain("PAUSED")
    audioMotionMock.setBars(makeBars(0.8))
    for (let frame = 0; frame < 12; frame += 1) drawCurrent(instance)
    expect(instance?.destroy).not.toHaveBeenCalled()

    state.music = { ...state.music, status: "loading" }
    harness.emit()
    expect(harness.lastPlain()).toContain("LOADING")
    expect(harness.lastPlain()).toContain("Loading audio…")
    harness.clearWrites()
    for (let frame = 0; frame < 6; frame += 1) drawCurrent(instance)
    expect(harness.writes.length).toBe(0)

    // Error state falls back to idle while still showing the current track.
    state.music = { ...state.music, status: "error" }
    harness.emit()
    expect(stripAnsi(harness.data())).toContain("IDLE")

    // Empty analyzer data resets to baseline.
    audioMotionMock.setBars([])
    harness.clearWrites()
    drawCurrent(instance)
    expect(harness.write).toHaveBeenCalled()
  })

  it("shows LOADING with baseline bars until playback actually starts", () => {
    const harness = makeHarness({
      music: makeTrackMusic({ status: "loading", currentTime: 0 }),
      graph: graph(),
    })
    const { session, state } = harness
    session.start()

    expect(audioMotionMock.instances).toHaveLength(1)
    expect(harness.data()).toContain("LOADING")
    expect(harness.data()).toContain("Loading audio…")
    expect(harness.data()).toContain("Midnight Study")

    // Analyzer bars arriving while loading must not drive live spectrum levels.
    const instance = audioMotionMock.instances[0]
    audioMotionMock.setBars(makeBars(0.9))
    harness.clearWrites()
    for (let frame = 0; frame < 8; frame += 1) drawCurrent(instance)
    expect(harness.writes).toHaveLength(0)

    // Playback starting switches to PLAYING and resumes live bars.
    state.music = { ...state.music, status: "playing" }
    harness.emit()
    expect(harness.lastPlain()).toContain("PLAYING")
    for (let frame = 0; frame < 8; frame += 1) drawCurrent(instance)
    expect(harness.data()).toMatch(/[█▆▇]/)
    expect(harness.data()).toContain("\x1b[1;35m")
  })

  it("keeps LOADING visible under reduced motion and without an audio graph", () => {
    const reduced = makeHarness({
      music: makeTrackMusic({ status: "loading" }),
      graph: graph(),
      reduced: true,
    })
    reduced.session.start()
    expect(audioMotionMock.instances).toHaveLength(0)
    expect(reduced.data()).toContain("LOADING")
    expect(reduced.data()).toContain("Midnight Study")

    reduced.state.music = { ...reduced.state.music, status: "playing" }
    reduced.emit()
    expect(reduced.lastPlain()).toContain("STATIC")
    expect(reduced.lastPlain()).toContain("Reduced motion: live spectrum off")

    const noGraph = makeHarness({
      music: makeTrackMusic({ status: "loading", currentTime: 0 }),
    })
    noGraph.session.start()
    expect(audioMotionMock.instances).toHaveLength(0)
    expect(noGraph.data()).toContain("LOADING")
    expect(noGraph.data()).toContain("Midnight Study")
    expect(noGraph.data()).toContain("Loading audio…")
  })

  it("uses track duration as fallback, clamps time, and omits missing time", () => {
    const harness = makeHarness({
      music: makeTrackMusic({
        currentTime: -5,
        duration: 0,
        track: { title: "Track", artist: "Artist", duration: 120 },
      }),
      graph: graph(),
    })
    harness.session.start()
    expect(harness.data()).toContain("0:00 / 2:00")

    harness.state.music = makeTrackMusic({
      currentTime: 999,
      duration: 100,
    })
    harness.emit()
    expect(harness.data()).toContain("1:40 / 1:40")

    harness.state.music = makeTrackMusic({
      currentTime: 5,
      duration: 0,
      track: { title: "Track", artist: "Artist", duration: 0 },
    })
    harness.clearWrites()
    harness.emit()
    expect(harness.lastPlain()).toContain("Track — Artist")
    expect(stripAnsi(harness.data())).not.toMatch(/\d+:\d\d \/ \d+:\d\d/)
  })

  it("recreates the analyzer when the graph changes or fails once", () => {
    const firstGraph = graph()
    const harness = makeHarness({
      music: makeTrackMusic(),
      graph: firstGraph,
    })
    const { session, state } = harness
    session.start()
    const first = audioMotionMock.instances[0]

    // Emitting with the same graph and subscriptions keeps the instance.
    harness.emit()
    expect(audioMotionMock.instances).toHaveLength(1)

    const secondGraph = graph()
    state.graph = secondGraph
    harness.emit()
    expect(first?.destroy).toHaveBeenCalledTimes(1)
    expect(audioMotionMock.instances).toHaveLength(2)
    const second = audioMotionMock.instances[1]

    // Stale analyzer callbacks are ignored.
    harness.clearWrites()
    drawCurrent(first)
    expect(harness.writes).toHaveLength(0)

    // Losing the graph tears down and shows the idle prompt.
    state.graph = null
    harness.emit()
    expect(second?.destroy).toHaveBeenCalledTimes(1)
    expect(harness.data()).toContain("No audio playing")

    // A construction failure is not retried for the same graph.
    audioMotionMock.failNext()
    state.graph = graph()
    harness.emit()
    const callsAfterFailure =
      audioMotionMock.AudioMotionAnalyzer.mock.calls.length
    harness.emit()
    expect(audioMotionMock.AudioMotionAnalyzer).toHaveBeenCalledTimes(
      callsAfterFailure
    )
    expect(harness.data()).toContain("IDLE")

    // A new graph identity retries and attaches.
    state.graph = graph()
    harness.emit()
    expect(audioMotionMock.AudioMotionAnalyzer).toHaveBeenCalledTimes(
      callsAfterFailure + 1
    )
    expect(audioMotionMock.instances).toHaveLength(3)
  })

  it("disables live analysis under reduced motion and can re-enable it", () => {
    const harness = makeHarness({
      music: makeTrackMusic(),
      graph: graph(),
      reduced: true,
    })
    harness.session.start()
    expect(audioMotionMock.instances).toHaveLength(0)
    expect(harness.data()).toContain("STATIC")
    expect(harness.data()).toContain("Reduced motion: live spectrum off")
    expect(harness.data()).toContain("Midnight Study")

    harness.state.reduced = false
    harness.emit()
    expect(audioMotionMock.instances).toHaveLength(1)
    expect(harness.lastPlain()).toContain("PLAYING")

    harness.state.reduced = true
    harness.emit()
    expect(audioMotionMock.instances[0]?.destroy).toHaveBeenCalledTimes(1)
    expect(harness.data()).toContain("STATIC")
  })

  it("forces a fresh full-screen paint when restarted after quitting", () => {
    const harness = makeHarness()
    harness.session.start()
    expect(harness.writes.length).toBe(2)
    harness.session.exit()

    harness.clearWrites()
    harness.session.start()
    expect(harness.writes[0]?.data).toBe(SPECTRUM_TUI_ENTER)
    expect(harness.writes[1]?.data).toContain("KSE AUDIO SPECTRUM")
    expect(harness.writes[1]?.data).toContain("IDLE")
  })

  it("reflows bars on resize and repaints the alternate screen", () => {
    const harness = makeHarness({
      music: makeTrackMusic(),
      graph: graph(),
    })
    const { session, state } = harness
    session.start()
    const instance = audioMotionMock.instances[0]

    state.size = { cols: 50, rows: 20 }
    harness.clearWrites()
    session.resize()
    expect(harness.writes.at(-1)?.data).toContain("\x1b[2J")
    expect(stripAnsi(harness.data())).toContain("KSE AUDIO SPECTRUM")

    // Same bar count, different width/height still forces a full repaint.
    state.size = { cols: 49, rows: 22 }
    harness.clearWrites()
    session.resize()
    expect(harness.writes.at(-1)?.data).toContain("\x1b[2J")

    audioMotionMock.setBars(makeBars(0.5))
    harness.clearWrites()
    drawCurrent(instance)
    audioMotionMock.setBars(makeBars(1))
    drawCurrent(instance)
    drawCurrent(instance)
    expect(harness.data()).toMatch(/[█▆▇]/)
    expect(harness.writes.length).toBeGreaterThan(0)
  })

  it("coalesces frames behind xterm write backpressure and flushes full resizes", () => {
    const harness = makeHarness({
      music: makeTrackMusic(),
      graph: graph(),
      auto: false,
    })
    const { session, state } = harness
    session.start()
    // ENTER is a raw write; the initial frame waits for its callback.
    expect(harness.writes).toHaveLength(2)
    expect(harness.writes[0]?.data).toBe(SPECTRUM_TUI_ENTER)
    const initialFrame = harness.writes[1]
    expect(initialFrame?.callback).toEqual(expect.any(Function))

    const instance = audioMotionMock.instances[0]
    audioMotionMock.setBars(makeBars(0.2))
    drawCurrent(instance)
    audioMotionMock.setBars(makeBars(1))
    drawCurrent(instance)
    drawCurrent(instance)
    // Only one frame remains in flight; later frames collapse into one pending.
    expect(harness.writes).toHaveLength(2)

    initialFrame?.callback?.()
    expect(harness.writes).toHaveLength(3)
    const normalFrame = harness.writes[2]
    expect(normalFrame?.data).toContain("\x1b[")
    expect(normalFrame?.data).not.toContain("\x1b[2J")
    normalFrame?.callback?.()
    expect(harness.writes).toHaveLength(3)

    // A second in-flight frame receives a full resize request while pending.
    drawCurrent(instance)
    expect(harness.writes).toHaveLength(4)
    state.size = { cols: 50, rows: 20 }
    session.resize()
    drawCurrent(instance)
    expect(harness.writes).toHaveLength(4)

    harness.writes[3]?.callback?.()
    expect(harness.writes).toHaveLength(5)
    expect(harness.writes[4]?.data).toContain("\x1b[2J")
    harness.writes[4]?.callback?.()

    // Exit during an in-flight write restores the screen and drops stale frames.
    audioMotionMock.setBars(makeBars(0.2))
    drawCurrent(instance)
    audioMotionMock.setBars(makeBars(1))
    drawCurrent(instance)
    drawCurrent(instance)
    expect(harness.writes).toHaveLength(6)
    const staleCallback = harness.writes[5]?.callback
    session.handleInput("\x03")
    expect(harness.writes.at(-1)?.data).toBe(SPECTRUM_TUI_LEAVE)
    const countAfterLeave = harness.writes.length
    staleCallback?.()
    expect(harness.writes).toHaveLength(countAfterLeave)

    // Analyzer callbacks after exit are ignored.
    drawCurrent(instance)
    expect(harness.writes).toHaveLength(countAfterLeave)
  })

  it("disposes active sessions without writing leave sequences", () => {
    const harness = makeHarness({
      music: makeTrackMusic(),
      graph: graph(),
    })
    const { session } = harness
    session.start()
    const instance = audioMotionMock.instances[0]
    harness.clearWrites()

    session.dispose()
    session.dispose()
    expect(instance?.destroy).toHaveBeenCalledTimes(1)
    expect(harness.unsubscribe).toHaveBeenCalledTimes(1)
    expect(harness.onExit).not.toHaveBeenCalled()
    expect(harness.data()).not.toContain(SPECTRUM_TUI_LEAVE)

    harness.emit()
    drawCurrent(instance)
    session.resize()
    expect(harness.writes).toHaveLength(0)
  })

  it("sizes bars dynamically even before the assistant opens the analyzer", () => {
    const harness = makeHarness({
      music: makeTrackMusic(),
      graph: graph(),
    })
    harness.state.size = { cols: 36, rows: 12 }
    harness.session.start()
    const instance = audioMotionMock.instances[0]
    audioMotionMock.setBars(makeBars(0.5))
    harness.clearWrites()
    drawCurrent(instance)
    audioMotionMock.setBars(makeBars(1))
    drawCurrent(instance)
    expect(harness.data()).toMatch(/[█▆▇]/)
    expect(spectrumTuiBarCount(36)).toBe(17)
  })
})
