import {
  clampNightLightStrength,
  clampNightLightTemperature,
  getCustomScheduleState,
  getNightLightColor,
  getNightLightOpacity,
  getNightLightScheduleState,
  getSunScheduleState,
  isCustomScheduleValid,
  isWithinSchedule,
  kelvinToRgb,
  parseClockTime,
} from "@/lib/system/night-light"
import { getSolarTimes } from "@/lib/system/solar"

describe("night light helpers", () => {
  it("clamps strength and temperature to supported ranges", () => {
    expect(clampNightLightStrength(-10)).toBe(0)
    expect(clampNightLightStrength(60.4)).toBe(60)
    expect(clampNightLightStrength(140)).toBe(100)
    expect(clampNightLightStrength(Number.NaN)).toBe(80)

    expect(clampNightLightTemperature(1000)).toBe(2000)
    expect(clampNightLightTemperature(3640)).toBe(3600)
    expect(clampNightLightTemperature(3650)).toBe(3700)
    expect(clampNightLightTemperature(9999)).toBe(6500)
    expect(clampNightLightTemperature(Number.POSITIVE_INFINITY)).toBe(3500)

    expect(getNightLightOpacity(40)).toBe(0.4)
    expect(getNightLightOpacity(140)).toBe(1)
    expect(getNightLightOpacity(0)).toBe(0)
  })

  it("maps Kelvin temperatures to warm-to-neutral RGB colors", () => {
    expect(kelvinToRgb(6500)).toEqual({ r: 255, g: 255, b: 255 })
    expect(kelvinToRgb(3500)).toEqual({ r: 255, g: 193, b: 141 })
    expect(kelvinToRgb(2000)).toEqual({ r: 255, g: 137, b: 14 })
    expect(getNightLightColor(3500)).toBe("rgb(255 193 141)")
    expect(getNightLightColor(6500)).toBe("rgb(255 255 255)")
  })

  it("parses and validates clock times", () => {
    expect(parseClockTime("00:00")).toBe(0)
    expect(parseClockTime("19:00")).toBe(1140)
    expect(parseClockTime("23:59")).toBe(1439)
    expect(parseClockTime("9:00")).toBeNull()
    expect(parseClockTime("24:00")).toBeNull()
    expect(parseClockTime("19:60")).toBeNull()
    expect(parseClockTime("night")).toBeNull()

    expect(isCustomScheduleValid("19:00", "nope")).toBe(false)
    expect(isCustomScheduleValid("nope", "06:00")).toBe(false)
    expect(isCustomScheduleValid("19:00", "19:00")).toBe(false)
    expect(isCustomScheduleValid("19:00", "06:00")).toBe(true)
  })

  it("evaluates same-day and overnight schedule windows", () => {
    expect(isWithinSchedule(600, 600, 600)).toBe(false)
    expect(isWithinSchedule(539, 540, 1020)).toBe(false)
    expect(isWithinSchedule(540, 540, 1020)).toBe(true)
    expect(isWithinSchedule(1020, 540, 1020)).toBe(false)

    expect(isWithinSchedule(1140, 1140, 360)).toBe(true)
    expect(isWithinSchedule(1380, 1140, 360)).toBe(true)
    expect(isWithinSchedule(360, 1140, 360)).toBe(false)
    expect(isWithinSchedule(300, 1140, 360)).toBe(true)
    expect(isWithinSchedule(720, 1140, 360)).toBe(false)
  })

  it("computes custom schedule state and next transitions", () => {
    expect(
      getCustomScheduleState(new Date(2026, 0, 1), "bad", "06:00")
    ).toBeNull()
    expect(
      getCustomScheduleState(new Date(2026, 0, 1), "19:00", "bad")
    ).toBeNull()
    expect(
      getCustomScheduleState(new Date(2026, 0, 1), "19:00", "19:00")
    ).toBeNull()

    expect(
      getCustomScheduleState(new Date(2026, 0, 1, 18, 0), "19:00", "06:00")
    ).toEqual({
      active: false,
      nextTransition: new Date(2026, 0, 1, 19, 0),
    })
    expect(
      getCustomScheduleState(new Date(2026, 0, 1, 20, 0), "19:00", "06:00")
    ).toEqual({
      active: true,
      nextTransition: new Date(2026, 0, 2, 6, 0),
    })
    expect(
      getCustomScheduleState(new Date(2026, 0, 1, 5, 0), "19:00", "06:00")
    ).toEqual({
      active: true,
      nextTransition: new Date(2026, 0, 1, 6, 0),
    })
    expect(
      getCustomScheduleState(new Date(2026, 0, 1, 19, 0), "19:00", "06:00")
    ).toEqual({
      active: true,
      nextTransition: new Date(2026, 0, 2, 6, 0),
    })
    expect(
      getCustomScheduleState(new Date(2026, 0, 1, 6, 0), "19:00", "06:00")
    ).toEqual({
      active: false,
      nextTransition: new Date(2026, 0, 1, 19, 0),
    })

    expect(
      getCustomScheduleState(new Date(2026, 0, 1, 10, 0), "09:00", "17:00")
    ).toEqual({
      active: true,
      nextTransition: new Date(2026, 0, 1, 17, 0),
    })
    expect(
      getCustomScheduleState(new Date(2026, 0, 1, 18, 0), "09:00", "17:00")
    ).toEqual({
      active: false,
      nextTransition: new Date(2026, 0, 2, 9, 0),
    })
  })

  it("computes sunset-to-sunrise state around solar times", () => {
    const day = new Date(2026, 2, 20, 12)
    const longitude = -day.getTimezoneOffset() / 4
    const location = { latitude: 0, longitude }
    const solar = getSolarTimes(day, location.latitude, longitude)!
    const beforeSunrise = new Date(solar.sunrise.getTime() - 60_000)
    const midday = new Date(
      (solar.sunrise.getTime() + solar.sunset.getTime()) / 2
    )
    const afterSunset = new Date(solar.sunset.getTime() + 60_000)
    const tomorrow = getSolarTimes(
      new Date(2026, 2, 21, 12),
      location.latitude,
      longitude
    )!

    expect(getSunScheduleState(beforeSunrise, location)).toEqual({
      active: true,
      nextTransition: solar.sunrise,
    })
    expect(getSunScheduleState(midday, location)).toEqual({
      active: false,
      nextTransition: solar.sunset,
    })
    expect(getSunScheduleState(afterSunset, location)).toEqual({
      active: true,
      nextTransition: tomorrow.sunrise,
    })

    expect(getSunScheduleState(day, { latitude: 90, longitude })).toBeNull()

    const transitionDay = new Date(2026, 5, 12, 12)
    const transitionLongitude = -transitionDay.getTimezoneOffset() / 4
    const transitionTimes = getSolarTimes(
      transitionDay,
      66,
      transitionLongitude
    )!
    expect(
      getSunScheduleState(new Date(transitionTimes.sunset.getTime() + 60_000), {
        latitude: 66,
        longitude: transitionLongitude,
      })
    ).toBeNull()
  })

  it("resolves schedule state per mode", () => {
    const now = new Date(2026, 0, 1, 20, 0)
    const location = { latitude: 0, longitude: 0 }

    expect(
      getNightLightScheduleState(now, "manual", "19:00", "06:00", null)
    ).toBeNull()
    expect(
      getNightLightScheduleState(
        now,
        "sunset-to-sunrise",
        "19:00",
        "06:00",
        null
      )
    ).toBeNull()
    expect(
      getNightLightScheduleState(
        now,
        "sunset-to-sunrise",
        "19:00",
        "06:00",
        location
      )
    ).toEqual(getSunScheduleState(now, location))
    expect(
      getNightLightScheduleState(now, "custom", "19:00", "06:00", null)
    ).toEqual(getCustomScheduleState(now, "19:00", "06:00"))
  })
})
