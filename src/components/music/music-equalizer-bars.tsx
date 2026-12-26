import * as React from "react"
import { AudioMotionAnalyzer } from "audiomotion-analyzer"

import { musicEngine } from "@/lib/music/engine"
import {
  aggregateSpectrumBars,
  SPECTRUM_MAX_DECIBELS,
  SPECTRUM_MAX_FREQ,
  SPECTRUM_MIN_DECIBELS,
  SPECTRUM_MIN_FREQ,
} from "@/lib/music/spectrum"
import {
  advanceSpectrumMeter,
  baselineSpectrumLevels,
  createSpectrumMeter,
  resetSpectrumMeter,
  type SpectrumMeterState,
} from "@/lib/music/spectrum-meter"
import { spectrumGainScale } from "@/lib/music/volume"
import { cn } from "@/lib/utils"

const BAR_COUNT = 4

type MusicEqualizerBarsProps = {
  playing: boolean
  className?: string
}

/**
 * Live audio spectrum analyzer powered by audioMotion-analyzer over the
 * shared playback graph. audioMotion computes octave bands and drives the
 * animation loop; the four visible bars adapt each band's recent range so
 * they rise from the bottom and bounce with the music. Bars fade to a
 * baseline when volume is muted or near silence, glide down to the baseline
 * when paused (unless reduced motion is requested), and reset without
 * analyzer data.
 */
export function MusicEqualizerBars({
  playing,
  className,
}: MusicEqualizerBarsProps) {
  const barsRef = React.useRef<Array<HTMLSpanElement | null>>([])
  const meterRef = React.useRef<SpectrumMeterState | null>(null)

  React.useEffect(() => {
    if (!meterRef.current) meterRef.current = createSpectrumMeter(BAR_COUNT)
    const meter = meterRef.current

    const paint = (scales: ReadonlyArray<number>) => {
      for (let index = 0; index < BAR_COUNT; index += 1) {
        const bar = barsRef.current[index]
        if (!bar) continue
        bar.style.transform = `scaleY(${scales[index].toFixed(3)})`
      }
    }
    const resetAll = () => {
      resetSpectrumMeter(meter)
      paint(baselineSpectrumLevels(BAR_COUNT))
    }
    const draw = (bars: Parameters<typeof aggregateSpectrumBars>[0]) => {
      const levels = aggregateSpectrumBars(bars)
      if (!levels) {
        resetAll()
        return
      }
      paint(
        advanceSpectrumMeter(
          meter,
          levels,
          spectrumGainScale(musicEngine.getGain())
        )
      )
    }

    resetAll()
    if (!playing) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const graph = musicEngine.getAudioGraph()
    if (!graph) return

    let analyzer: AudioMotionAnalyzer | null = null
    try {
      analyzer = new AudioMotionAnalyzer({
        audioCtx: graph.context,
        source: graph.source,
        connectSpeakers: false,
        start: true,
        useCanvas: false,
        mode: 8,
        frequencyScale: "log",
        minFreq: SPECTRUM_MIN_FREQ,
        maxFreq: SPECTRUM_MAX_FREQ,
        smoothing: 0.65,
        fftSize: 2048,
        minDecibels: SPECTRUM_MIN_DECIBELS,
        maxDecibels: SPECTRUM_MAX_DECIBELS,
        width: 64,
        height: 64,
        onCanvasDraw: (instance) => {
          draw(instance.getBars())
        },
      })
    } catch {
      resetAll()
    }

    return () => {
      analyzer?.destroy()
      resetAll()
    }
  }, [playing])

  return (
    <span
      aria-hidden="true"
      data-slot="music-eq"
      data-playing={playing ? "true" : "false"}
      className={cn(
        "music-eq inline-flex h-3 shrink-0 items-end gap-[2px]",
        className
      )}
    >
      {Array.from({ length: BAR_COUNT }, (_, index) => (
        <span
          key={index}
          ref={(element) => {
            barsRef.current[index] = element
          }}
          className="music-eq-bar w-[2px] rounded-full bg-current"
        />
      ))}
    </span>
  )
}
