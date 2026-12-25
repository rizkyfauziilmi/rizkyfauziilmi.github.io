import * as React from "react"

import { musicEngine } from "@/lib/music/engine"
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
 * Live audio spectrum analyzer backed by the Web Audio analyser on the shared
 * playback engine. Each band is normalized against its recent range so bars
 * rise from the bottom and bounce with the music instead of sitting at a
 * static level. Bars reset to a baseline when paused or without analyser data.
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

    const setScale = (index: number, scale: number) => {
      const bar = barsRef.current[index]
      if (!bar) return
      const clamped = Math.min(1, Math.max(MIN_SCALE, scale))
      bar.style.transform = `scaleY(${clamped.toFixed(3)})`
    }
    const resetBar = (index: number) => {
      const state = states[index]
      state.seen = false
      state.min = 0
      state.max = 0
      state.display = MIN_SCALE
      setScale(index, MIN_SCALE)
    }
    const draw = () => {
      const levels = musicEngine.readSpectrum(BAR_COUNT)
      if (!levels) {
        for (let index = 0; index < BAR_COUNT; index += 1) resetBar(index)
        return
      }
      for (let index = 0; index < BAR_COUNT; index += 1) {
        const state = states[index]
        const raw = Math.min(1, Math.max(0, levels[index]))
        if (!state.seen) {
          state.seen = true
          state.min = raw
          state.max = raw
          setScale(index, state.display)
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
        setScale(index, state.display)
      }
    }

    for (let index = 0; index < BAR_COUNT; index += 1) resetBar(index)
    if (!playing) return

    draw()
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    let frame = 0
    let cancelled = false
    const tick = () => {
      if (cancelled) return
      draw()
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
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
