import {
  formatLocalClock,
  formatSolarSummary,
  getSolarPhase,
  getSolarTimes,
} from "@/lib/system/solar"

const HOUR_MS = 60 * 60 * 1000

function localTimeHours(date: Date) {
  return date.getHours() + date.getMinutes() / 60
}

describe("solar helpers", () => {
  it("rejects invalid coordinates", () => {
    const date = new Date(2026, 2, 20, 12)
    expect(getSolarTimes(date, Number.NaN, 0)).toBeNull()
    expect(getSolarTimes(date, 0, Number.POSITIVE_INFINITY)).toBeNull()
    expect(getSolarTimes(date, 91, 0)).toBeNull()
    expect(getSolarTimes(date, 0, -181)).toBeNull()
  })

  it("calculates approximate sunrise and sunset instants for the local day", () => {
    const day = new Date(2026, 2, 20, 23, 30)
    // Align longitude with the runner's UTC offset so solar noon is near local noon.
    const longitude = -day.getTimezoneOffset() / 4
    const times = getSolarTimes(day, 0, longitude)!

    expect(times.sunrise.getDate()).toBe(20)
    expect(times.sunset.getDate()).toBe(20)
    expect(localTimeHours(times.sunrise)).toBeGreaterThan(5.5)
    expect(localTimeHours(times.sunrise)).toBeLessThan(6.5)
    expect(localTimeHours(times.sunset)).toBeGreaterThan(17.5)
    expect(localTimeHours(times.sunset)).toBeLessThan(18.5)

    const summerDay = new Date(2026, 5, 21, 12)
    const summer = getSolarTimes(
      summerDay,
      60,
      -summerDay.getTimezoneOffset() / 4
    )!
    expect(summer.sunset.getTime() - summer.sunrise.getTime()).toBeGreaterThan(
      15 * HOUR_MS
    )
  })

  it("returns null during polar day and polar night", () => {
    expect(getSolarTimes(new Date(2026, 5, 21, 12), 80, 0)).toBeNull()
    expect(getSolarTimes(new Date(2026, 11, 21, 12), 80, 0)).toBeNull()
  })

  it("resolves day and night phases around sunrise and sunset", () => {
    const day = new Date(2026, 2, 20, 12)
    const longitude = -day.getTimezoneOffset() / 4
    const location = { latitude: 0, longitude }
    const solar = getSolarTimes(day, location.latitude, longitude)!
    const beforeSunrise = new Date(solar.sunrise.getTime() - 60_000)
    const atSunrise = new Date(solar.sunrise)
    const midday = new Date(
      (solar.sunrise.getTime() + solar.sunset.getTime()) / 2
    )
    const atSunset = new Date(solar.sunset)
    const afterSunset = new Date(solar.sunset.getTime() + 60_000)
    const tomorrow = getSolarTimes(
      new Date(2026, 2, 21, 12),
      location.latitude,
      longitude
    )!

    expect(getSolarPhase(beforeSunrise, location)).toEqual({
      phase: "night",
      nextTransition: solar.sunrise,
    })
    expect(getSolarPhase(atSunrise, location)).toEqual({
      phase: "day",
      nextTransition: solar.sunset,
    })
    expect(getSolarPhase(midday, location)).toEqual({
      phase: "day",
      nextTransition: solar.sunset,
    })
    expect(getSolarPhase(atSunset, location)).toEqual({
      phase: "night",
      nextTransition: tomorrow.sunrise,
    })
    expect(getSolarPhase(afterSunset, location)).toEqual({
      phase: "night",
      nextTransition: tomorrow.sunrise,
    })

    expect(getSolarPhase(day, { latitude: 90, longitude })).toBeNull()

    const transitionDay = new Date(2026, 5, 11, 12)
    const transitionLongitude = -transitionDay.getTimezoneOffset() / 4
    const transitionLocation = { latitude: 66, longitude: transitionLongitude }
    const transitionTimes = getSolarTimes(
      transitionDay,
      transitionLocation.latitude,
      transitionLocation.longitude
    )!
    expect(
      getSolarPhase(
        new Date(transitionTimes.sunset.getTime() + 60_000),
        transitionLocation
      )
    ).toBeNull()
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
    expect(formatLocalClock(new Date(2026, 0, 1, 18, 45), "12h")).toBe(
      "6:45 PM"
    )
    expect(
      formatSolarSummary(
        {
          sunrise: new Date(2026, 0, 1, 5, 7),
          sunset: new Date(2026, 0, 1, 18, 45),
        },
        "12h"
      )
    ).toBe("Sunset 6:45 PM · Sunrise 5:07 AM")
    const withSeconds = {
      sunrise: new Date(2026, 0, 1, 5, 7, 9),
      sunset: new Date(2026, 0, 1, 18, 45, 30),
    }
    expect(formatLocalClock(withSeconds.sunset, "24h", true)).toBe("18:45:30")
    expect(formatSolarSummary(withSeconds, "24h", true)).toBe(
      "Sunset 18:45:30 · Sunrise 05:07:09"
    )
  })
})
