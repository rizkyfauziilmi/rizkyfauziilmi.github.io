import {
  clampNightLightStrength,
  clampNightLightTemperature,
  getNightLightColor,
  getNightLightOpacity,
  getNightLightScheduleState,
  kelvinToRgb,
} from "@/lib/system/night-light"
import { getCustomScheduleState } from "@/lib/system/schedule"
import { getSolarPhase } from "@/lib/system/solar"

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

  it("resolves schedule state per mode", () => {
    const now = new Date(2026, 0, 1, 20, 0)
    const location = { latitude: 0, longitude: 0 }
    const day = new Date(2026, 2, 20, 12)
    const longitude = -day.getTimezoneOffset() / 4
    const solarLocation = { latitude: 0, longitude }
    const phase = getSolarPhase(day, solarLocation)!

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
        day,
        "sunset-to-sunrise",
        "19:00",
        "06:00",
        solarLocation
      )
    ).toEqual({
      active: phase.phase === "night",
      nextTransition: phase.nextTransition,
    })
    expect(
      getNightLightScheduleState(now, "custom", "19:00", "06:00", location)
    ).toEqual(getCustomScheduleState(now, "19:00", "06:00"))
  })
})
