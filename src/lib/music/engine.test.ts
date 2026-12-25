import {
  MUSIC_AUDIO_ERROR,
  MusicEngine,
  type MusicEngineListeners,
} from "@/lib/music/engine"

type FakeAudio = Omit<
  HTMLAudioElement,
  "duration" | "readyState" | "play" | "pause" | "removeAttribute"
> & {
  duration: number
  readyState: number
  play: ReturnType<typeof vi.fn<() => Promise<void>>>
  pause: ReturnType<typeof vi.fn<() => void>>
  removeAttribute: ReturnType<typeof vi.fn<(name: string) => void>>
}

function makeAudio(options: { throwSeekTimes?: number } = {}): {
  audio: FakeAudio
  loadedSrc: () => string | null
} {
  const target = new EventTarget()
  let src: string | null = null
  let currentTime = 0
  let throwSeekTimes = options.throwSeekTimes ?? 0

  Object.defineProperty(target, "src", {
    configurable: true,
    get: () => src ?? "",
    set: (value: string) => {
      src = value
    },
  })
  Object.defineProperty(target, "currentTime", {
    configurable: true,
    get: () => currentTime,
    set: (value: number) => {
      if (throwSeekTimes > 0) {
        throwSeekTimes -= 1
        throw new Error("metadata not ready")
      }
      currentTime = value
    },
  })

  const audio = target as unknown as FakeAudio
  audio.preload = ""
  audio.duration = Number.NaN
  audio.readyState = 0
  audio.volume = 1
  audio.play = vi.fn(() => Promise.resolve())
  audio.pause = vi.fn<() => void>()
  audio.removeAttribute = vi.fn((name: string) => {
    if (name === "src") src = null
  })
  return { audio, loadedSrc: () => src }
}

function makeAudioContext(options: { failSource?: boolean } = {}) {
  const analyzerData = new Uint8Array(8)
  const analyser = {
    fftSize: 0,
    smoothingTimeConstant: 0,
    frequencyBinCount: 4,
    getByteFrequencyData: vi.fn((target: Uint8Array) => {
      target.set(analyzerData.subarray(0, target.length))
    }),
    connect: vi.fn(),
    disconnect: vi.fn(),
  }
  const gainNode = {
    gain: { value: 1 },
    connect: vi.fn(),
    disconnect: vi.fn(),
  }
  const source = {
    connect: vi.fn(),
    disconnect: vi.fn(),
  }
  const context = {
    state: "suspended",
    destination: {},
    createMediaElementSource: vi.fn(() => {
      if (options.failSource) throw new Error("no source")
      return source
    }),
    createAnalyser: vi.fn(() => analyser),
    createGain: vi.fn(() => gainNode),
    resume: vi.fn(() => Promise.resolve()),
    close: vi.fn(() => Promise.resolve()),
  }
  return { context, analyzerData, analyser, gainNode, source }
}

function setup(
  options: {
    audio?: ReturnType<typeof makeAudio>
    listeners?: MusicEngineListeners
    audioContext?: ReturnType<typeof makeAudioContext>
    createAudioContext?: () => AudioContext | null
  } = {}
) {
  const audioBox = options.audio ?? makeAudio()
  const createAudio = vi.fn(() => audioBox.audio)
  const providedContext = options.audioContext
  const createAudioContext =
    options.createAudioContext ??
    (providedContext
      ? () => providedContext.context as unknown as AudioContext
      : undefined)
  const engine = new MusicEngine({ createAudio, createAudioContext })
  const listeners: MusicEngineListeners = {
    onTimeUpdate: vi.fn(),
    onEnded: vi.fn(),
    onError: vi.fn(),
    ...options.listeners,
  }
  engine.setListeners(listeners)
  return { engine, audioBox, createAudio, listeners }
}

describe("MusicEngine", () => {
  it("creates native audio lazily and applies gain, source, and seeks", async () => {
    const { engine, audioBox, createAudio, listeners } = setup()

    // Before the first play, there is no media element yet.
    expect(engine.getCurrentTime()).toBeNull()
    engine.setGain(0.25)
    engine.pause()
    engine.seekTo(10)
    expect(createAudio).not.toHaveBeenCalled()

    await engine.play("/music/one.mp3", 12.5)

    const { audio } = audioBox
    expect(createAudio).toHaveBeenCalledTimes(1)
    expect(audio.preload).toBe("none")
    expect(audio.src).toBe("/music/one.mp3")
    expect(audio.play).toHaveBeenCalledTimes(1)
    expect(audio.volume).toBe(0.25)

    // Loading metadata applies the pending seek and notifies listeners.
    audio.duration = 200
    audio.readyState = 1
    audio.dispatchEvent(new Event("loadedmetadata"))
    expect(audio.currentTime).toBe(12.5)
    expect(listeners.onTimeUpdate).toHaveBeenCalledWith(12.5, 200)

    // A second metadata event with no pending seek is a no-op for seeking.
    audio.dispatchEvent(new Event("loadedmetadata"))
    expect(audio.currentTime).toBe(12.5)

    expect(engine.getCurrentTime()).toBe(12.5)
    audio.currentTime = Number.NaN
    expect(engine.getCurrentTime()).toBeNull()
    // A non-finite element time falls back to zero when replaying.
    engine.seekTo(3)
    await engine.play("/music/one.mp3", 0)
    expect(audio.currentTime).toBe(0)
  })

  it("ignores media callbacks before an audio element exists", () => {
    const { engine, listeners } = setup()
    const internal = engine as unknown as Record<string, () => void>
    internal.handleTimeUpdate()
    internal.handleLoadedMetadata()
    internal.handleDurationChange()
    expect(listeners.onTimeUpdate).not.toHaveBeenCalled()
  })

  it("handles media events, same-source seeks, and seek thresholds", async () => {
    const { engine, audioBox, listeners } = setup()
    await engine.play("/music/track.mp3", 4)
    const { audio } = audioBox
    audio.readyState = 1
    audio.duration = Number.NaN
    audio.currentTime = 4

    audio.dispatchEvent(new Event("timeupdate"))
    expect(listeners.onTimeUpdate).toHaveBeenLastCalledWith(4, null)

    audio.duration = 180
    audio.currentTime = 6
    audio.dispatchEvent(new Event("timeupdate"))
    expect(listeners.onTimeUpdate).toHaveBeenLastCalledWith(6, 180)

    audio.currentTime = 7
    audio.dispatchEvent(new Event("durationchange"))
    expect(listeners.onTimeUpdate).toHaveBeenLastCalledWith(7, 180)

    audio.dispatchEvent(new Event("ended"))
    expect(listeners.onEnded).toHaveBeenCalledTimes(1)

    audio.dispatchEvent(new Event("error"))
    expect(listeners.onError).toHaveBeenCalledWith(MUSIC_AUDIO_ERROR)

    // Same source: large difference seeks, small difference leaves position.
    await engine.play("/music/track.mp3", 10)
    expect(audio.currentTime).toBe(10)
    await engine.play("/music/track.mp3", 10.04)
    expect(audio.currentTime).toBe(10)
    await engine.play("/music/track.mp3", 20)
    expect(audio.currentTime).toBe(20)
    audio.currentTime = Number.NaN
    await engine.play("/music/track.mp3", 12)
    expect(audio.currentTime).toBe(12)

    engine.seekTo(-5)
    expect(audio.currentTime).toBe(0)
    engine.seekTo(Number.NaN)
    expect(audio.currentTime).toBe(0)
    audio.readyState = 0
    engine.seekTo(30)
    expect(audio.currentTime).toBe(0)
    audio.readyState = 1
    audio.dispatchEvent(new Event("loadedmetadata"))
    expect(audio.currentTime).toBe(30)
  })

  it("retries a pending seek when the media element throws before metadata", async () => {
    const audioBox = makeAudio({ throwSeekTimes: 1 })
    const { engine } = setup({ audio: audioBox })
    await engine.play("/music/slow.mp3", 15)
    const { audio } = audioBox
    audio.readyState = 1
    audio.duration = 120

    // First metadata event fails to assign currentTime, keeping the seek pending.
    expect(() => audio.dispatchEvent(new Event("loadedmetadata"))).not.toThrow()
    expect(audio.src).toBe("/music/slow.mp3")
    audio.dispatchEvent(new Event("loadedmetadata"))
    expect(audio.currentTime).toBe(15)
  })

  it("surfaces synchronous play failures and continues playback", async () => {
    const { engine, audioBox } = setup()
    audioBox.audio.play.mockImplementationOnce(() => {
      throw new Error("play blocked")
    })
    await expect(engine.play("/music/a.mp3", 0)).rejects.toThrow("play blocked")

    await engine.play("/music/b.mp3", 0)
    expect(audioBox.audio.src).toBe("/music/b.mp3")
  })

  it("clamps gain updates and keeps native audio volume in sync", async () => {
    const { engine, audioBox } = setup()
    await engine.play("/music/fallback.mp3", 0)
    const { audio } = audioBox
    expect(audio.volume).toBe(1)

    engine.setGain(0.5)
    expect(audio.volume).toBe(0.5)
    engine.setGain(Number.NaN)
    expect(audio.volume).toBe(0)
    engine.setGain(2)
    expect(audio.volume).toBe(1)
    engine.setGain(-1)
    expect(audio.volume).toBe(0)
  })

  it("uses the default Audio constructor when available", async () => {
    const audioBox = makeAudio()
    vi.stubGlobal("Audio", function FakeAudio() {
      return audioBox.audio
    })
    try {
      const engine = new MusicEngine()
      await engine.play("/music/default.mp3", 1)
      expect(audioBox.audio.src).toBe("/music/default.mp3")
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it("routes audio through a Web Audio analyser and reads spectrum bands", async () => {
    const graph = makeAudioContext()
    const { engine, audioBox } = setup({ audioContext: graph })
    expect(engine.readSpectrum()).toBeNull()

    await engine.play("/music/spectrum.mp3", 0)
    const { audio } = audioBox
    expect(graph.context.createMediaElementSource).toHaveBeenCalledWith(audio)
    expect(graph.analyser.fftSize).toBe(128)
    expect(graph.analyser.smoothingTimeConstant).toBe(0.75)
    expect(graph.source.connect).toHaveBeenCalledWith(graph.analyser)
    expect(graph.analyser.connect).toHaveBeenCalledWith(graph.gainNode)
    expect(graph.gainNode.connect).toHaveBeenCalledWith(
      graph.context.destination
    )
    expect(graph.context.resume).toHaveBeenCalledTimes(1)
    expect(audio.volume).toBe(1)
    expect(engine.readSpectrum()).toEqual([0, 0, 0, 0])

    // Changing the analyser size reallocates the cached spectrum buffer.
    graph.analyzerData.set([255, 255, 128, 128, 64, 0, 0, 0])
    graph.analyser.frequencyBinCount = 8
    const levels = engine.readSpectrum()
    expect(levels).toHaveLength(4)
    expect(levels?.[0]).toBeCloseTo(0.8)
    expect(levels?.[1]).toBe(1)
    expect(levels?.[2]).toBeCloseTo((128 / 255) * 1.2)
    expect(levels?.[3]).toBeCloseTo((16 / 255) * 1.4)
    expect(engine.readSpectrum(4)).toHaveLength(4)

    // An empty spectrum buffer yields zero levels instead of NaN.
    graph.analyser.frequencyBinCount = 0
    expect(engine.readSpectrum()).toEqual([0, 0, 0, 0])

    engine.setGain(0.4)
    expect(graph.gainNode.gain.value).toBe(0.4)
    expect(audio.volume).toBe(1)

    // Repeat plays reuse the existing graph without reconnecting.
    await engine.play("/music/spectrum.mp3", 1)
    expect(graph.context.createMediaElementSource).toHaveBeenCalledTimes(1)

    engine.dispose()
    expect(graph.source.disconnect).toHaveBeenCalled()
    expect(graph.analyser.disconnect).toHaveBeenCalled()
    expect(graph.gainNode.disconnect).toHaveBeenCalled()
    expect(graph.context.close).toHaveBeenCalled()
    expect(engine.readSpectrum()).toBeNull()
  })

  it("falls back to native volume when Web Audio is unavailable or fails", async () => {
    const unavailable = setup({ createAudioContext: () => null })
    await unavailable.engine.play("/music/plain.mp3", 0)
    expect(unavailable.engine.readSpectrum()).toBeNull()
    expect(unavailable.audioBox.audio.volume).toBe(1)
    unavailable.engine.setGain(0.3)
    expect(unavailable.audioBox.audio.volume).toBe(0.3)
    await unavailable.engine.play("/music/plain.mp3", 0)
    expect(unavailable.audioBox.audio.src).toBe("/music/plain.mp3")

    const failing = makeAudioContext({ failSource: true })
    const failed = setup({
      audioContext: failing,
      createAudioContext: () => failing.context as unknown as AudioContext,
    })
    await failed.engine.play("/music/failing.mp3", 0)
    expect(failing.context.createMediaElementSource).toHaveBeenCalledTimes(1)
    expect(failing.context.close).toHaveBeenCalled()
    expect(failed.audioBox.audio.volume).toBe(1)
    failed.engine.setGain(0.5)
    expect(failed.audioBox.audio.volume).toBe(0.5)
    expect(failed.engine.readSpectrum()).toBeNull()
    failed.engine.dispose()

    // Rejected resume/close promises are ignored.
    const rejecting = makeAudioContext()
    rejecting.context.resume.mockReturnValueOnce(
      Promise.reject(new Error("blocked"))
    )
    rejecting.context.close.mockReturnValueOnce(
      Promise.reject(new Error("closed"))
    )
    const resumed = setup({ audioContext: rejecting })
    await resumed.engine.play("/music/reject.mp3", 0)
    await resumed.engine.play("/music/reject.mp3", 0)
    resumed.engine.dispose()
    await Promise.resolve()
  })

  it("disposes audio, detaches listeners, and handles unused engines", async () => {
    const { engine, audioBox, listeners } = setup()
    await engine.play("/music/dispose.mp3", 0)
    const { audio } = audioBox

    engine.dispose()

    expect(audio.pause).toHaveBeenCalledTimes(1)
    expect(audio.removeAttribute).toHaveBeenCalledWith("src")
    expect(engine.getCurrentTime()).toBeNull()

    // Audio events are detached and callbacks cleared after disposal.
    audio.dispatchEvent(new Event("timeupdate"))
    audio.dispatchEvent(new Event("error"))
    expect(listeners.onTimeUpdate).not.toHaveBeenCalled()
    expect(listeners.onError).not.toHaveBeenCalled()

    // Disposing an unused engine is harmless.
    const unused = new MusicEngine({ createAudio: () => audioBox.audio })
    unused.dispose()
  })
})
