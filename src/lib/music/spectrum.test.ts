import {
  aggregateSpectrumBars,
  resampleSpectrumBars,
  SPECTRUM_MAX_DECIBELS,
  SPECTRUM_MAX_FREQ,
  SPECTRUM_MIN_DECIBELS,
  SPECTRUM_MIN_FREQ,
  SPECTRUM_RANGE_LABEL,
} from "@/lib/music/spectrum"

function bar(freq: number, value: number) {
  return { freq, value: [value] as [number] }
}

describe("spectrum analyzer tuning", () => {
  it("exposes the shared frequency, decibel, and footer range values", () => {
    expect(SPECTRUM_MIN_FREQ).toBe(20)
    expect(SPECTRUM_MAX_FREQ).toBe(12000)
    expect(SPECTRUM_MIN_DECIBELS).toBe(-100)
    expect(SPECTRUM_MAX_DECIBELS).toBe(-15)
    expect(SPECTRUM_RANGE_LABEL).toBe("20 Hz - 12 kHz")
  })
})

describe("aggregateSpectrumBars", () => {
  it("averages analyzer bars into four frequency bands", () => {
    const levels = aggregateSpectrumBars([
      bar(32, 0.2),
      bar(65, 0.4),
      bar(130, 0.6),
      bar(260, 0.8),
      bar(520, 0.4),
      bar(1046, 0.3),
      bar(2093, 0.5),
      bar(4186, 0.9),
      bar(8372, 0.7),
      bar(16744, 0.2),
    ])
    const expected = [0.4, 0.6, 0.4, 0.6]
    expect(levels).toHaveLength(expected.length)
    expected.forEach((value, index) =>
      expect(levels?.[index]).toBeCloseTo(value)
    )
  })

  it("returns zero for bands without analyzer bars", () => {
    expect(aggregateSpectrumBars([bar(65, 0.5)])).toEqual([0.5, 0, 0, 0])
    expect(aggregateSpectrumBars([bar(1046, 0.5)])).toEqual([0, 0, 0.5, 0])
    expect(aggregateSpectrumBars([bar(16744, 0.25)])).toEqual([0, 0, 0, 0.25])
  })

  it("returns null when there is no analyzer data", () => {
    expect(aggregateSpectrumBars([])).toBeNull()
  })
})

describe("resampleSpectrumBars", () => {
  it("interpolates analyzer bars into evenly spaced columns", () => {
    const bars = [bar(32, 0), bar(65, 1), bar(130, 0)]
    expect(resampleSpectrumBars(bars, 5)).toEqual([0, 0.5, 1, 0.5, 0])
    expect(resampleSpectrumBars(bars, 0)).toEqual([])
  })

  it("clamps values and handles single bars or single columns", () => {
    expect(resampleSpectrumBars([bar(32, 2), bar(65, -1)], 3)).toEqual([
      1, 0.5, 0,
    ])
    expect(resampleSpectrumBars([bar(32, 0.4)], 3)).toEqual([0.4, 0.4, 0.4])
    expect(resampleSpectrumBars([bar(32, 0.2), bar(65, 0.8)], 1)).toEqual([0.2])
  })

  it("returns null when there is no analyzer data", () => {
    expect(resampleSpectrumBars([], 4)).toBeNull()
  })
})
