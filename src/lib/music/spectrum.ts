import type { AnalyzerBarData } from "audiomotion-analyzer"

const LOW_MID_EDGE_HZ = 250
const HIGH_MID_EDGE_HZ = 1000
const TREBLE_EDGE_HZ = 4000

type SpectrumBar = Pick<AnalyzerBarData, "freq" | "value">

/**
 * Collapses audioMotion analyzer bars into four band levels (bass, low-mid,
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
