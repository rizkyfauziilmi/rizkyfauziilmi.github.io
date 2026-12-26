import {
  advanceSpectrumMeter,
  baselineSpectrumLevels,
  createSpectrumMeter,
  resetSpectrumMeter,
  scaleSpectrumLevel,
  SPECTRUM_BASELINE,
} from "@/lib/music/spectrum-meter"

describe("spectrum meter", () => {
  it("creates, resets, and scales baseline levels", () => {
    const meter = createSpectrumMeter(2)
    expect(meter).toEqual([
      { seen: false, min: 0, max: 0, display: SPECTRUM_BASELINE },
      { seen: false, min: 0, max: 0, display: SPECTRUM_BASELINE },
    ])
    expect(baselineSpectrumLevels(3)).toEqual([
      SPECTRUM_BASELINE,
      SPECTRUM_BASELINE,
      SPECTRUM_BASELINE,
    ])

    advanceSpectrumMeter(meter, [0.8, 0.4])
    resetSpectrumMeter(meter)
    expect(meter.every((band) => !band.seen && band.display === 0.15)).toBe(
      true
    )
  })

  it("scales levels above the baseline and clamps gain", () => {
    expect(scaleSpectrumLevel(0.8, 1)).toBeCloseTo(0.8)
    expect(scaleSpectrumLevel(0.8, 0.1)).toBeCloseTo(0.215)
    expect(scaleSpectrumLevel(0.8, 0.5)).toBeCloseTo(0.475)
    expect(scaleSpectrumLevel(0.8, 0)).toBe(SPECTRUM_BASELINE)
    expect(scaleSpectrumLevel(-1, -1)).toBe(SPECTRUM_BASELINE)
    expect(scaleSpectrumLevel(2, 2)).toBeCloseTo(1)
  })

  it("tracks the first snapshot, attacks, releases, and clamps raw levels", () => {
    const meter = createSpectrumMeter(1)
    // First snapshot establishes the range while the bar stays at baseline.
    expect(advanceSpectrumMeter(meter, [0.4], 1)).toEqual([SPECTRUM_BASELINE])
    expect(meter[0]).toEqual({ seen: true, min: 0.4, max: 0.4, display: 0.15 })

    // A higher value rises toward the top of the recent range.
    const risen = advanceSpectrumMeter(meter, [2], 1)[0]
    expect(risen).toBeGreaterThan(0.4)
    const higher = advanceSpectrumMeter(meter, [2], 1)[0]
    expect(higher).toBeGreaterThan(risen)

    // A lower value releases toward zero; missing values behave as zero.
    const released = advanceSpectrumMeter(meter, [], 1)[0]
    expect(released).toBeLessThan(higher)
    expect(advanceSpectrumMeter(meter, [-1], 1)[0]).toBeLessThan(released)

    // The gain scale applies above the baseline.
    expect(advanceSpectrumMeter(meter, [0], 0)[0]).toBe(SPECTRUM_BASELINE)
  })

  it("adapts the recent range bounds over time", () => {
    const meter = createSpectrumMeter(1)
    advanceSpectrumMeter(meter, [0.2], 1)
    for (let frame = 0; frame < 10; frame += 1) {
      advanceSpectrumMeter(meter, [0.8], 1)
    }
    expect(meter[0].min).toBeGreaterThan(0.2)
    const peak = meter[0].max
    expect(peak).toBe(0.8)

    for (let frame = 0; frame < 10; frame += 1) {
      advanceSpectrumMeter(meter, [0.2], 1)
    }
    expect(meter[0].max).toBeLessThan(peak)
  })
})
