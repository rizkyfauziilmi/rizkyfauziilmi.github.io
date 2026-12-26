import { getSolarTimes, type SolarCoordinates } from "@/lib/system/solar"

/** Default night-light tint strength percentage. */
export const DEFAULT_NIGHT_LIGHT_STRENGTH = 80
/** Minimum night-light tint strength percentage. */
export const MIN_NIGHT_LIGHT_STRENGTH = 0
/** Maximum night-light tint strength percentage. */
export const MAX_NIGHT_LIGHT_STRENGTH = 100

/** Warmest accepted color temperature in Kelvin. */
export const MIN_NIGHT_LIGHT_TEMPERATURE = 2000
/** Neutral white color temperature in Kelvin. */
export const MAX_NIGHT_LIGHT_TEMPERATURE = 6500
/** Color temperature slider increment in Kelvin. */
export const NIGHT_LIGHT_TEMPERATURE_STEP = 100
/** Default warm color temperature in Kelvin. */
export const DEFAULT_NIGHT_LIGHT_TEMPERATURE = 3500

/** Default custom schedule start time (19:00). */
export const DEFAULT_NIGHT_LIGHT_START = "19:00"
/** Default custom schedule end time (06:00). */
export const DEFAULT_NIGHT_LIGHT_END = "06:00"

/** How night light activation is controlled. */
export type NightLightSchedule = "manual" | "sunset-to-sunrise" | "custom"

/** Persisted coordinates for the sunset-to-sunrise schedule. */
export type NightLightLocation = SolarCoordinates

/** Computed activation state and next boundary for automatic schedules. */
export type NightLightScheduleState = {
  active: boolean
  nextTransition: Date
}

/** Clamps and rounds a strength percentage; invalid values use the default. */
export function clampNightLightStrength(value: number) {
  if (!Number.isFinite(value)) return DEFAULT_NIGHT_LIGHT_STRENGTH
  return Math.round(
    Math.min(
      MAX_NIGHT_LIGHT_STRENGTH,
      Math.max(MIN_NIGHT_LIGHT_STRENGTH, value)
    )
  )
}

/** Clamps a Kelvin value and snaps it to the nearest 100 K step. */
export function clampNightLightTemperature(value: number) {
  if (!Number.isFinite(value)) return DEFAULT_NIGHT_LIGHT_TEMPERATURE
  const clamped = Math.min(
    MAX_NIGHT_LIGHT_TEMPERATURE,
    Math.max(MIN_NIGHT_LIGHT_TEMPERATURE, value)
  )
  return (
    Math.round(clamped / NIGHT_LIGHT_TEMPERATURE_STEP) *
    NIGHT_LIGHT_TEMPERATURE_STEP
  )
}

/** Converts strength 0–100 into the overlay opacity fraction. */
export function getNightLightOpacity(strength: number) {
  return clampNightLightStrength(strength) / 100
}

function clampChannel(value: number) {
  return Math.min(255, Math.max(0, Math.round(value)))
}

/**
 * Approximates the sRGB color of a blackbody temperature between 2000 K and
 * 6500 K. 6500 K resolves to pure white so multiply blending stays neutral.
 */
export function kelvinToRgb(kelvin: number) {
  const temperature = clampNightLightTemperature(kelvin)
  if (temperature >= MAX_NIGHT_LIGHT_TEMPERATURE) {
    return { r: 255, g: 255, b: 255 }
  }

  const t = temperature / 100
  const r = 255
  const g = 99.4708025861 * Math.log(t) - 161.1195681661
  const b = 138.5177312231 * Math.log(t - 10) - 305.0447927307

  return {
    r: clampChannel(r),
    g: clampChannel(g),
    b: clampChannel(b),
  }
}

/** Returns a CSS RGB color for the night-light temperature. */
export function getNightLightColor(kelvin: number) {
  const { r, g, b } = kelvinToRgb(kelvin)
  return `rgb(${r} ${g} ${b})`
}

/** Parses a 24-hour `HH:mm` string into minutes since midnight. */
export function parseClockTime(value: string) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value)
  if (!match) return null
  return Number(match[1]) * 60 + Number(match[2])
}

/** Returns whether both times are valid and differ by at least one minute. */
export function isCustomScheduleValid(start: string, end: string) {
  const startMinutes = parseClockTime(start)
  const endMinutes = parseClockTime(end)
  return (
    startMinutes !== null && endMinutes !== null && startMinutes !== endMinutes
  )
}

/** Returns whether a minute-of-day falls inside a daily schedule window. */
export function isWithinSchedule(
  nowMinutes: number,
  startMinutes: number,
  endMinutes: number
) {
  if (startMinutes === endMinutes) return false
  if (startMinutes < endMinutes) {
    return nowMinutes >= startMinutes && nowMinutes < endMinutes
  }
  return nowMinutes >= startMinutes || nowMinutes < endMinutes
}

function createBoundary(date: Date, minutes: number, dayOffset: number) {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + dayOffset,
    Math.floor(minutes / 60),
    minutes % 60
  )
}

/** Computes custom schedule activity and the next boundary after `now`. */
export function getCustomScheduleState(
  now: Date,
  start: string,
  end: string
): NightLightScheduleState | null {
  const startMinutes = parseClockTime(start)
  const endMinutes = parseClockTime(end)
  if (
    startMinutes === null ||
    endMinutes === null ||
    startMinutes === endMinutes
  ) {
    return null
  }

  const nowMinutes = now.getHours() * 60 + now.getMinutes()
  const active = isWithinSchedule(nowMinutes, startMinutes, endMinutes)
  const transitions = [
    createBoundary(now, startMinutes, 0),
    createBoundary(now, endMinutes, 0),
    createBoundary(now, startMinutes, 1),
    createBoundary(now, endMinutes, 1),
  ]
    .filter((boundary) => boundary.getTime() > now.getTime())
    .sort((a, b) => a.getTime() - b.getTime())

  return { active, nextTransition: transitions[0] }
}

/** Computes sunset-to-sunrise activity and the next solar transition. */
export function getSunScheduleState(
  now: Date,
  location: NightLightLocation
): NightLightScheduleState | null {
  const today = getSolarTimes(now, location.latitude, location.longitude)
  if (!today) return null

  if (now < today.sunrise) {
    return { active: true, nextTransition: today.sunrise }
  }
  if (now < today.sunset) {
    return { active: false, nextTransition: today.sunset }
  }

  const tomorrow = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    12
  )
  const tomorrowTimes = getSolarTimes(
    tomorrow,
    location.latitude,
    location.longitude
  )
  if (!tomorrowTimes) return null

  return { active: true, nextTransition: tomorrowTimes.sunrise }
}

/** Resolves the active state and next transition for any schedule mode. */
export function getNightLightScheduleState(
  now: Date,
  schedule: NightLightSchedule,
  start: string,
  end: string,
  location: NightLightLocation | null
): NightLightScheduleState | null {
  if (schedule === "custom") {
    return getCustomScheduleState(now, start, end)
  }
  if (schedule === "sunset-to-sunrise") {
    return location ? getSunScheduleState(now, location) : null
  }
  return null
}
