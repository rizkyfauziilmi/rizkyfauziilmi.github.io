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

const ZENITH_DEGREES = 90.833
const MS_PER_MINUTE = 60_000
const DAYS_IN_YEAR = 365

function toRadians(degrees: number) {
  return (degrees * Math.PI) / 180
}

function toDegrees(radians: number) {
  return (radians * 180) / Math.PI
}

function getDayOfYear(date: Date) {
  const start = Date.UTC(date.getFullYear(), 0, 0)
  const current = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  return Math.floor((current - start) / (24 * 60 * MS_PER_MINUTE))
}

/**
 * Computes approximate sunrise and sunset instants for the date's local
 * calendar day using the NOAA solar position equations.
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

  const gamma = ((2 * Math.PI) / DAYS_IN_YEAR) * (getDayOfYear(date) - 1)
  const eqTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma))
  const declination =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma)

  const latitudeRadians = toRadians(latitude)
  const cosHourAngle =
    Math.cos(toRadians(ZENITH_DEGREES)) /
      (Math.cos(latitudeRadians) * Math.cos(declination)) -
    Math.tan(latitudeRadians) * Math.tan(declination)

  if (cosHourAngle > 1 || cosHourAngle < -1) {
    return null
  }

  const hourAngle = toDegrees(Math.acos(cosHourAngle))
  const sunriseUtcMinutes = 720 - 4 * (longitude + hourAngle) - eqTime
  const sunsetUtcMinutes = 720 - 4 * (longitude - hourAngle) - eqTime
  const utcMidnight = Date.UTC(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  )

  return {
    sunrise: new Date(utcMidnight + sunriseUtcMinutes * MS_PER_MINUTE),
    sunset: new Date(utcMidnight + sunsetUtcMinutes * MS_PER_MINUTE),
  }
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
