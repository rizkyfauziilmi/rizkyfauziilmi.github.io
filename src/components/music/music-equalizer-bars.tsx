import * as React from "react"

import { musicEngine } from "@/lib/music/engine"
import {
  aggregateSpectrumBars,
  SPECTRUM_MAX_DECIBELS,
  SPECTRUM_MAX_FREQ,
  SPECTRUM_MIN_DECIBELS,
  SPECTRUM_MIN_FREQ,
} from "@/lib/music/spectrum"
import { SpectrumAnalyzer } from "@/lib/music/spectrum-analyzer"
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
 * Live audio spectrum analyzer tapped into the shared playback graph through
 * a lightweight AnalyserNode. It aggregates log-frequency bars into four
 * visible bands whose recent range adapts so they rise from the bottom and
 * bounce with the music. Bars fade to a baseline when volume is muted or near
 * silence, glide down to the baseline when paused (unless reduced motion is
 * requested), and reset without analyzer data.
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

    let analyzer: SpectrumAnalyzer | null = null
    try {
      analyzer = new SpectrumAnalyzer({
        context: graph.context,
        source: graph.source,
        fftSize: 2048,
        smoothing: 0.65,
        minDecibels: SPECTRUM_MIN_DECIBELS,
        maxDecibels: SPECTRUM_MAX_DECIBELS,
        minFreq: SPECTRUM_MIN_FREQ,
        maxFreq: SPECTRUM_MAX_FREQ,
        onFrame: (instance) => {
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
