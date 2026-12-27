/** Low-frequency edge shared by both spectrum analyzers. */
export const SPECTRUM_MIN_FREQ = 20
/** High-frequency edge where the bundled catalog's audible content ends. */
export const SPECTRUM_MAX_FREQ = 12000
/** Bottom of the dB window mapped to zero height by the analyzer. */
export const SPECTRUM_MIN_DECIBELS = -100
/** Top of the dB window mapped to full height by the analyzer. */
export const SPECTRUM_MAX_DECIBELS = -15
/** Human-readable frequency range shown by the terminal spectrum TUI. */
export const SPECTRUM_RANGE_LABEL = `${SPECTRUM_MIN_FREQ} Hz - ${SPECTRUM_MAX_FREQ / 1000} kHz`

const LOW_MID_EDGE_HZ = 250
const HIGH_MID_EDGE_HZ = 1000
const TREBLE_EDGE_HZ = 4000

/** One log-frequency analyzer bar with a normalized 0–1 value. */
export type SpectrumBar = {
  freq: number
  value: [number]
}

/**
 * Resamples ordered analyzer bars to `count` evenly spaced log-frequency
 * columns, interpolating linearly between neighboring bars. Returns `null`
 * when no bars are available.
 */
export function resampleSpectrumBars(
  bars: ReadonlyArray<SpectrumBar>,
  count: number
): number[] | null {
  if (bars.length === 0) return null
  if (count <= 0) return []
  const levels = bars.map((bar) => Math.min(1, Math.max(0, bar.value[0])))
  if (levels.length === 1 || count === 1) {
    const value = levels[0]
    return Array.from({ length: count }, () => value)
  }
  const last = levels.length - 1
  return Array.from({ length: count }, (_, index) => {
    const position = (index / (count - 1)) * last
    const lower = Math.floor(position)
    const upper = Math.min(last, Math.ceil(position))
    const lowerValue = levels[lower]
    const upperValue = levels[upper]
    return lowerValue + (upperValue - lowerValue) * (position - lower)
  })
}

/**
 * Collapses spectrum analyzer bars into four band levels (bass, low-mid,
 * high-mid, treble), returning `null` when no bars are available.
 */
export function aggregateSpectrumBars(
  bars: ReadonlyArray<SpectrumBar>
): number[] | null {
  if (bars.length === 0) return null
  const totals = [0, 0, 0, 0]
  const counts = [0, 0, 0, 0]
  for (const bar of bars) {
    const group =
      bar.freq < LOW_MID_EDGE_HZ
        ? 0
        : bar.freq < HIGH_MID_EDGE_HZ
          ? 1
          : bar.freq < TREBLE_EDGE_HZ
            ? 2
            : 3
    totals[group] += bar.value[0]
    counts[group] += 1
  }
  return totals.map((total, index) =>
    counts[index] > 0 ? total / counts[index] : 0
  )
}
