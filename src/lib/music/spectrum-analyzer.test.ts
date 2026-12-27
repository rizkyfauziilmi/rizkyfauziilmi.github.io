import {
  sampleLogSpectrumBars,
  SPECTRUM_ANALYZER_BAR_COUNT,
  SpectrumAnalyzer,
} from "@/lib/music/spectrum-analyzer"

describe("sampleLogSpectrumBars", () => {
  it("averages byte data into log-spaced bars normalized to 0–1", () => {
    const bars = sampleLogSpectrumBars(
      [0, 51, 102, 153, 204, 255],
      8000,
      8,
      1000,
      4000,
      2
    )

    expect(bars).toHaveLength(2)
    expect(bars[0]?.freq).toBeCloseTo(Math.sqrt(1000 * 2000))
    expect(bars[0]?.value).toEqual([0.2])
    expect(bars[1]?.freq).toBeCloseTo(Math.sqrt(2000 * 4000))
    expect(bars[1]?.value).toEqual([0.5])
  })

  it("clamps levels and reuses the last bin when bands exceed the data", () => {
    const sparse: ArrayLike<number> = {
      length: 3,
      0: -10,
      1: undefined as unknown as number,
      2: 255,
    }
    const bars = sampleLogSpectrumBars(sparse, 8000, 8, 20, 12000, 4)

    expect(bars).toHaveLength(4)
    expect(bars.every((bar) => bar.value[0] >= 0 && bar.value[0] <= 1)).toBe(
      true
    )
    expect(bars[0]?.value[0]).toBe(0)
    expect(bars.at(-1)?.value[0]).toBe(1)
    expect(bars[0]?.freq).toBeLessThan(bars[3]?.freq ?? 0)
  })

  it("returns no bars without frequency data or a positive bar count", () => {
    expect(sampleLogSpectrumBars([], 48000, 2048, 20, 12000, 64)).toEqual([])
    expect(sampleLogSpectrumBars([1, 2, 3], 48000, 2048, 20, 12000, 0)).toEqual(
      []
    )
  })
})

describe("SpectrumAnalyzer", () => {
  type FakeAnalyser = {
    fftSize: number
    smoothingTimeConstant: number
    minDecibels: number
    maxDecibels: number
    frequencyBinCount: number
    getByteFrequencyData: ReturnType<
      typeof vi.fn<(data: Uint8Array<ArrayBuffer>) => void>
    >
  }

  let callbacks: Map<number, FrameRequestCallback>
  let nextFrameId: number
  let frequencyData: Uint8Array<ArrayBuffer>
  let fakeAnalyser: FakeAnalyser
  let source: {
    connect: ReturnType<typeof vi.fn>
    disconnect: ReturnType<typeof vi.fn>
  }
  let context: AudioContext
  let requestFrame: ReturnType<typeof vi.fn>

  function runFrame(timestamp: number, id = [...callbacks.keys()].at(-1)) {
    if (id === undefined) throw new Error("No animation frame scheduled")
    const callback = callbacks.get(id)
    callbacks.delete(id)
    callback?.(timestamp)
  }

  beforeEach(() => {
    callbacks = new Map()
    nextFrameId = 1
    frequencyData = new Uint8Array([255, 255, 255, 255, 255, 255])
    fakeAnalyser = {
      fftSize: 2048,
      smoothingTimeConstant: 0.65,
      minDecibels: -100,
      maxDecibels: -15,
      frequencyBinCount: 6,
      getByteFrequencyData: vi.fn<(data: Uint8Array<ArrayBuffer>) => void>(
        (data) => {
          data.set(frequencyData)
        }
      ),
    }
    source = {
      connect: vi.fn(),
      disconnect: vi.fn(),
    }
    context = {
      sampleRate: 8000,
      createAnalyser: vi.fn(() => fakeAnalyser),
    } as unknown as AudioContext
    requestFrame = vi.fn((callback: FrameRequestCallback) => {
      const id = nextFrameId
      nextFrameId += 1
      callbacks.set(id, callback)
      return id
    })
    vi.stubGlobal("requestAnimationFrame", requestFrame)
    vi.stubGlobal(
      "cancelAnimationFrame",
      vi.fn((id: number) => {
        callbacks.delete(id)
      })
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  function makeAnalyzer(
    overrides: Partial<ConstructorParameters<typeof SpectrumAnalyzer>[0]> = {}
  ) {
    const onFrame = vi.fn<(instance: SpectrumAnalyzer) => void>()
    const analyzer = new SpectrumAnalyzer({
      context,
      source: source as unknown as AudioNode,
      fftSize: 8,
      smoothing: 0.6,
      minDecibels: -90,
      maxDecibels: -20,
      minFreq: 20,
      maxFreq: 12000,
      onFrame,
      ...overrides,
    })
    return { analyzer, onFrame }
  }

  it("configures a headless analyser tap and samples on animation frames", () => {
    const { analyzer, onFrame } = makeAnalyzer()

    expect(context.createAnalyser).toHaveBeenCalledTimes(1)
    expect(fakeAnalyser).toMatchObject({
      fftSize: 8,
      smoothingTimeConstant: 0.6,
      minDecibels: -90,
      maxDecibels: -20,
    })
    expect(source.connect).toHaveBeenCalledWith(fakeAnalyser)
    expect(requestFrame).toHaveBeenCalledTimes(1)
    expect(onFrame).not.toHaveBeenCalled()
    expect(analyzer.getBars()).toHaveLength(SPECTRUM_ANALYZER_BAR_COUNT)
    expect(analyzer.getBars().every((bar) => bar.value[0] === 0)).toBe(true)

    runFrame(100)

    expect(fakeAnalyser.getByteFrequencyData).toHaveBeenCalledTimes(1)
    expect(onFrame).toHaveBeenCalledTimes(1)
    expect(onFrame).toHaveBeenCalledWith(analyzer)
    expect(analyzer.getBars()).toHaveLength(SPECTRUM_ANALYZER_BAR_COUNT)
    expect(analyzer.getBars().every((bar) => bar.value[0] === 1)).toBe(true)
    expect(requestFrame).toHaveBeenCalledTimes(2)
  })

  it("caps sampling to maxFPS, supports custom bar counts, and disconnects on destroy", () => {
    const { analyzer, onFrame } = makeAnalyzer({
      maxFPS: 30,
      barCount: 4,
    })
    const firstFrame = [...callbacks.keys()][0]
    const initialFrameId = firstFrame as number

    runFrame(0, initialFrameId)
    expect(onFrame).toHaveBeenCalledTimes(1)
    expect(analyzer.getBars()).toHaveLength(4)

    runFrame(10)
    expect(onFrame).toHaveBeenCalledTimes(1)

    runFrame(40)
    expect(onFrame).toHaveBeenCalledTimes(2)

    const scheduledId = [...callbacks.keys()][0] as number
    const scheduled = callbacks.get(scheduledId)
    analyzer.destroy()
    expect(cancelAnimationFrame).toHaveBeenCalledWith(scheduledId)
    expect(source.disconnect).toHaveBeenCalledWith(fakeAnalyser)

    analyzer.destroy()
    expect(source.disconnect).toHaveBeenCalledTimes(1)
    scheduled?.(50)
    expect(onFrame).toHaveBeenCalledTimes(2)
    expect(requestFrame).toHaveBeenCalledTimes(4)
  })

  it("samples every frame without maxFPS and tolerates graph teardown errors", () => {
    const { analyzer, onFrame } = makeAnalyzer({ maxFPS: 0, barCount: 2 })
    source.disconnect.mockImplementation(() => {
      throw new Error("already disconnected")
    })

    runFrame(100)
    runFrame(101)
    expect(onFrame).toHaveBeenCalledTimes(2)
    expect(analyzer.getBars()).toHaveLength(2)

    expect(() => analyzer.destroy()).not.toThrow()
  })
})
