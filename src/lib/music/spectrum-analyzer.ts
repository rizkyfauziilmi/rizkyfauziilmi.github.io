import type { SpectrumBar } from "@/lib/music/spectrum"

/** Default number of log-spaced frequency bars produced by the analyzer. */
export const SPECTRUM_ANALYZER_BAR_COUNT = 64

/** Configuration for a Web Audio spectrum tap on the shared Music graph. */
export type SpectrumAnalyzerOptions = {
  context: AudioContext
  source: AudioNode
  fftSize: number
  smoothing: number
  minDecibels: number
  maxDecibels: number
  minFreq: number
  maxFreq: number
  /** Frame rate cap; omit or pass 0 to sample on every animation frame. */
  maxFPS?: number
  /** Number of log-spaced frequency bars; defaults to 64. */
  barCount?: number
  onFrame: (analyzer: SpectrumAnalyzer) => void
}

/**
 * Resamples byte frequency data into evenly spaced log-frequency bars
 * normalized to 0–1. Empty input or a non-positive bar count returns no bars.
 */
export function sampleLogSpectrumBars(
  frequencyData: ArrayLike<number>,
  sampleRate: number,
  fftSize: number,
  minFreq: number,
  maxFreq: number,
  barCount: number
): SpectrumBar[] {
  if (frequencyData.length === 0 || barCount <= 0) return []
  const binWidth = sampleRate / fftSize
  const lastBin = frequencyData.length - 1
  const rangeRatio = maxFreq / minFreq
  const bars: SpectrumBar[] = []

  for (let index = 0; index < barCount; index += 1) {
    const lowFreq = minFreq * rangeRatio ** (index / barCount)
    const highFreq = minFreq * rangeRatio ** ((index + 1) / barCount)
    const startBin = Math.floor(lowFreq / binWidth)
    const endBin = Math.max(startBin + 1, Math.ceil(highFreq / binWidth))
    let total = 0
    let count = 0
    for (let bin = startBin; bin < endBin; bin += 1) {
      total += frequencyData[Math.min(bin, lastBin)] ?? 0
      count += 1
    }
    const value = Math.min(1, Math.max(0, total / count / 255))
    bars.push({
      freq: Math.sqrt(lowFreq * highFreq),
      value: [value],
    })
  }

  return bars
}

/**
 * Lightweight AnalyserNode-based spectrum analyzer for the shared Web Audio
 * graph. It taps the graph source without routing to speakers, samples log
 * frequency bars on animation frames, and disconnects cleanly on destroy.
 */
export class SpectrumAnalyzer {
  private readonly source: AudioNode
  private readonly analyzer: AnalyserNode
  private readonly frequencyData: Uint8Array<ArrayBuffer>
  private readonly sampleRate: number
  private readonly fftSize: number
  private readonly minFreq: number
  private readonly maxFreq: number
  private readonly barCount: number
  private readonly frameInterval: number
  private readonly onFrame: (analyzer: SpectrumAnalyzer) => void
  private bars: SpectrumBar[]
  private frameId = 0
  private lastFrameTime = Number.NEGATIVE_INFINITY
  private destroyed = false

  constructor(options: SpectrumAnalyzerOptions) {
    const analyzer = options.context.createAnalyser()
    analyzer.fftSize = options.fftSize
    analyzer.smoothingTimeConstant = options.smoothing
    analyzer.minDecibels = options.minDecibels
    analyzer.maxDecibels = options.maxDecibels
    options.source.connect(analyzer)

    this.source = options.source
    this.analyzer = analyzer
    this.frequencyData = new Uint8Array(analyzer.frequencyBinCount)
    this.sampleRate = options.context.sampleRate
    this.fftSize = options.fftSize
    this.minFreq = options.minFreq
    this.maxFreq = options.maxFreq
    this.barCount = options.barCount ?? SPECTRUM_ANALYZER_BAR_COUNT
    this.frameInterval = options.maxFPS ? 1000 / options.maxFPS : 0
    this.onFrame = options.onFrame
    this.bars = sampleLogSpectrumBars(
      this.frequencyData,
      this.sampleRate,
      this.fftSize,
      this.minFreq,
      this.maxFreq,
      this.barCount
    )
    this.frameId = requestAnimationFrame(this.tick)
  }

  /** Latest sampled log-frequency bars. */
  getBars(): readonly SpectrumBar[] {
    return this.bars
  }

  /** Stops sampling and disconnects the analyzer tap from the source. */
  destroy(): void {
    if (this.destroyed) return
    this.destroyed = true
    cancelAnimationFrame(this.frameId)
    try {
      this.source.disconnect(this.analyzer)
    } catch {
      // The shared graph may already be disconnected during teardown.
    }
  }

  private readonly tick = (timestamp: number): void => {
    if (this.destroyed) return
    this.frameId = requestAnimationFrame(this.tick)
    if (timestamp - this.lastFrameTime < this.frameInterval) return
    this.lastFrameTime = timestamp
    this.analyzer.getByteFrequencyData(this.frequencyData)
    this.bars = sampleLogSpectrumBars(
      this.frequencyData,
      this.sampleRate,
      this.fftSize,
      this.minFreq,
      this.maxFreq,
      this.barCount
    )
    this.onFrame(this)
  }
}
