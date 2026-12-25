import { aggregateSpectrumBars } from "@/lib/music/spectrum"

function bar(freq: number, value: number) {
  return { freq, value: [value] as [number] }
}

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
