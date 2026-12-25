import * as React from "react"
import { AudioMotionAnalyzer } from "audiomotion-analyzer"

import { musicEngine } from "@/lib/music/engine"
import { aggregateSpectrumBars } from "@/lib/music/spectrum"
import { spectrumGainScale } from "@/lib/music/volume"
import { cn } from "@/lib/utils"

const BAR_COUNT = 4
const MIN_SCALE = 0.15
const MIN_RANGE = 0.1
const MIN_RISE = 0.002
const MIN_DRIFT = 0.00005
const MAX_DECAY = 0.0004
const ATTACK = 0.35
const RELEASE = 0.18

type BarState = {
  seen: boolean
  min: number
  max: number
  display: number
}

function createBarStates(): BarState[] {
  return Array.from({ length: BAR_COUNT }, () => ({
    seen: false,
    min: 0,
    max: 0,
    display: MIN_SCALE,
  }))
}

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
  const statesRef = React.useRef<BarState[] | null>(null)

  React.useEffect(() => {
    if (!statesRef.current) statesRef.current = createBarStates()
    const states = statesRef.current

    const setScale = (index: number, scale: number, volumeScale = 1) => {
      const bar = barsRef.current[index]
      if (!bar) return
      const clamped = Math.min(1, Math.max(MIN_SCALE, scale))
      const final =
        MIN_SCALE +
        (clamped - MIN_SCALE) * Math.min(1, Math.max(0, volumeScale))
      bar.style.transform = `scaleY(${final.toFixed(3)})`
    }
    const resetBar = (index: number) => {
      const state = states[index]
      state.seen = false
      state.min = 0
      state.max = 0
      state.display = MIN_SCALE
      setScale(index, MIN_SCALE)
    }
    const resetAll = () => {
      for (let index = 0; index < BAR_COUNT; index += 1) resetBar(index)
    }
    const draw = (bars: Parameters<typeof aggregateSpectrumBars>[0]) => {
      const levels = aggregateSpectrumBars(bars)
      if (!levels) {
        resetAll()
        return
      }
      const volumeScale = spectrumGainScale(musicEngine.getGain())
      for (let index = 0; index < BAR_COUNT; index += 1) {
        const state = states[index]
        const raw = Math.min(1, Math.max(0, levels[index]))
        if (!state.seen) {
          state.seen = true
          state.min = raw
          state.max = raw
          setScale(index, state.display, volumeScale)
          continue
        }
        state.min = Math.min(
          raw,
          state.min + (raw - state.min) * MIN_RISE + MIN_DRIFT
        )
        state.max = Math.max(raw, state.max - MAX_DECAY)
        const range = Math.max(MIN_RANGE, state.max - state.min)
        const target = Math.min(1, Math.max(0, (raw - state.min) / range))
        state.display +=
          (target - state.display) * (target > state.display ? ATTACK : RELEASE)
        setScale(index, state.display, volumeScale)
      }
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
        smoothing: 0.75,
        fftSize: 2048,
        minDecibels: -85,
        maxDecibels: -25,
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
