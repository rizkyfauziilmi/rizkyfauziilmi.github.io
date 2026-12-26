import {
  formatLocalClock,
  formatSolarSummary,
  getSolarTimes,
} from "@/lib/system/solar"

const HOUR_MS = 60 * 60 * 1000

describe("solar helpers", () => {
  it("rejects invalid coordinates", () => {
    const date = new Date(2026, 2, 20, 12)
    expect(getSolarTimes(date, Number.NaN, 0)).toBeNull()
    expect(getSolarTimes(date, 0, Number.POSITIVE_INFINITY)).toBeNull()
    expect(getSolarTimes(date, 91, 0)).toBeNull()
    expect(getSolarTimes(date, 0, -181)).toBeNull()
  })

  it("calculates approximate sunrise and sunset instants", () => {
    const day = new Date(2026, 2, 20, 12)
    const times = getSolarTimes(day, 0, 0)!
    const utcMidnight = Date.UTC(2026, 2, 20)
    const sunriseOffset = times.sunrise.getTime() - utcMidnight
    const sunsetOffset = times.sunset.getTime() - utcMidnight

    expect(sunriseOffset).toBeGreaterThan(5.5 * HOUR_MS)
    expect(sunriseOffset).toBeLessThan(6.5 * HOUR_MS)
    expect(sunsetOffset).toBeGreaterThan(17.5 * HOUR_MS)
    expect(sunsetOffset).toBeLessThan(18.5 * HOUR_MS)

    const summer = getSolarTimes(new Date(2026, 5, 21, 12), 60, 0)!
    expect(summer.sunset.getTime() - summer.sunrise.getTime()).toBeGreaterThan(
      15 * HOUR_MS
    )
  })

  it("returns null during polar day and polar night", () => {
    expect(getSolarTimes(new Date(2026, 5, 21, 12), 80, 0)).toBeNull()
    expect(getSolarTimes(new Date(2026, 11, 21, 12), 80, 0)).toBeNull()
  })

  it("formats local clock times and solar summaries", () => {
    expect(formatLocalClock(new Date(2026, 0, 1, 5, 7))).toBe("05:07")
    expect(formatLocalClock(new Date(2026, 0, 1, 18, 45))).toBe("18:45")
    expect(
      formatSolarSummary({
        sunrise: new Date(2026, 0, 1, 5, 7),
        sunset: new Date(2026, 0, 1, 18, 45),
      })
    ).toBe("Sunset 18:45 · Sunrise 05:07")
  })
})
