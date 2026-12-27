import { getTimes } from "suncalc"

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

/** Formats a local clock time as 24-hour `HH:mm`. */
export function formatLocalClock(date: Date) {
  const hours = String(date.getHours()).padStart(2, "0")
  const minutes = String(date.getMinutes()).padStart(2, "0")
  return `${hours}:${minutes}`
}

/** Formats a daily solar window for display in Settings. */
export function formatSolarSummary(times: SolarTimes) {
  return `Sunset ${formatLocalClock(times.sunset)} · Sunrise ${formatLocalClock(times.sunrise)}`
}
