/** Minimum visible height shared by DOM and TUI spectrum bars. */
export const SPECTRUM_BASELINE = 0.15

const MIN_RANGE = 0.1
const MIN_RISE = 0.002
const MIN_DRIFT = 0.00005
const MAX_DECAY = 0.0004
const ATTACK = 0.35
const RELEASE = 0.18

/** Per-bar adaptive range and smoothed display level. */
export type SpectrumMeterBand = {
  seen: boolean
  min: number
  max: number
  display: number
}

/** Mutable meter state shared by spectrum visualizers. */
export type SpectrumMeterState = SpectrumMeterBand[]

/** Creates an idle meter with every bar at the baseline. */
export function createSpectrumMeter(count: number): SpectrumMeterState {
  return Array.from({ length: count }, () => ({
    seen: false,
    min: 0,
    max: 0,
    display: SPECTRUM_BASELINE,
  }))
}

/** Resets meter history so bars settle at the baseline. */
export function resetSpectrumMeter(state: SpectrumMeterState): void {
  for (const band of state) {
    band.seen = false
    band.min = 0
    band.max = 0
    band.display = SPECTRUM_BASELINE
  }
}

/** Returns `count` baseline bar heights. */
export function baselineSpectrumLevels(count: number): number[] {
  return Array.from({ length: count }, () => SPECTRUM_BASELINE)
}

/**
 * Applies a 0–1 visibility scale above the baseline, keeping bars at full
 * height for ordinary volume and fading them near silence or mute.
 */
export function scaleSpectrumLevel(display: number, gainScale: number): number {
  const clamped = Math.min(1, Math.max(SPECTRUM_BASELINE, display))
  const volume = Math.min(1, Math.max(0, gainScale))
  return SPECTRUM_BASELINE + (clamped - SPECTRUM_BASELINE) * volume
}

/**
 * Advances adaptive per-band normalization one frame and returns display
 * heights including the baseline and gain scale. Mutates `state`.
 */
export function advanceSpectrumMeter(
  state: SpectrumMeterState,
  levels: ReadonlyArray<number>,
  gainScale = 1
): number[] {
  return state.map((band, index) => {
    const raw = Math.min(1, Math.max(0, levels[index] ?? 0))
    if (!band.seen) {
      band.seen = true
      band.min = raw
      band.max = raw
      return scaleSpectrumLevel(band.display, gainScale)
    }
    band.min = Math.min(raw, band.min + (raw - band.min) * MIN_RISE + MIN_DRIFT)
    band.max = Math.max(raw, band.max - MAX_DECAY)
    const range = Math.max(MIN_RANGE, band.max - band.min)
    const target = Math.min(1, Math.max(0, (raw - band.min) / range))
    band.display +=
      (target - band.display) * (target > band.display ? ATTACK : RELEASE)
    return scaleSpectrumLevel(band.display, gainScale)
  })
}
