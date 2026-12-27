import { getTimes } from "suncalc"

import { formatClockTime } from "@/lib/common/date"
import type { TimeFormat } from "@/lib/system/os-clock"

/** Geographic coordinates used for local sunrise/sunset calculations. */
export type SolarCoordinates = {
  latitude: number
  longitude: number
}

/** Local instants for sunrise and sunset on a given calendar day. */
export type SolarTimes = {
  sunrise: Date
  sunset: Date
}

/** Current daylight phase and the next sunrise/sunset boundary. */
export type SolarPhaseState = {
  phase: "day" | "night"
  nextTransition: Date
}

/**
 * Computes sunrise and sunset instants for the date's local civil day.
 * Returns null for invalid coordinates or polar day/night conditions.
 */
export function getSolarTimes(
  date: Date,
  latitude: number,
  longitude: number
): SolarTimes | null {
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  ) {
    return null
  }

  // Positive east of UTC, matching SunCalc's civil-day offset convention.
  const utcOffsetMinutes = -date.getTimezoneOffset()
  const times = getTimes(date, latitude, longitude, 0, utcOffsetMinutes)
  if (!times.sunrise || !times.sunset) return null
  return { sunrise: times.sunrise, sunset: times.sunset }
}

/**
 * Resolves daylight activity and the next solar boundary for the given
 * coordinates. Returns null when the sun does not cross the horizon today or
 * tomorrow (polar day/night).
 */
export function getSolarPhase(
  now: Date,
  location: SolarCoordinates
): SolarPhaseState | null {
  const today = getSolarTimes(now, location.latitude, location.longitude)
  if (!today) return null

  if (now < today.sunrise) {
    return { phase: "night", nextTransition: today.sunrise }
  }
  if (now < today.sunset) {
    return { phase: "day", nextTransition: today.sunset }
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

  return { phase: "night", nextTransition: tomorrowTimes.sunrise }
}

/** Formats a local clock time in the selected display format. */
export function formatLocalClock(
  date: Date,
  timeFormat: TimeFormat = "24h",
  showSeconds = false
) {
  return formatClockTime(date, timeFormat, { seconds: showSeconds })
}

/** Formats a daily solar window for display in Settings. */
export function formatSolarSummary(
  times: SolarTimes,
  timeFormat: TimeFormat = "24h",
  showSeconds = false
) {
  return `Sunset ${formatLocalClock(times.sunset, timeFormat, showSeconds)} · Sunrise ${formatLocalClock(times.sunrise, timeFormat, showSeconds)}`
}
