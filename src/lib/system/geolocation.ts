import type { NightLightLocation } from "@/lib/system/night-light"

/** Error message shown when the browser lacks geolocation support. */
export const LOCATION_UNAVAILABLE_MESSAGE =
  "Location is not available in this browser."
/** Error message shown when location permission is denied. */
export const LOCATION_PERMISSION_MESSAGE =
  "Location access is required to calculate sunrise and sunset."
/** Error message shown when the browser's location provider fails. */
export const LOCATION_POSITION_UNAVAILABLE_MESSAGE =
  "Your browser could not determine your location. Try again or use a different browser."
/** Error message shown when the browser's location request times out. */
export const LOCATION_TIMEOUT_MESSAGE =
  "The location request timed out. Try again."

const POSITION_UNAVAILABLE = 2
const TIMEOUT = 3

function getGeolocationErrorMessage(code?: number) {
  if (code === POSITION_UNAVAILABLE) {
    return LOCATION_POSITION_UNAVAILABLE_MESSAGE
  }
  if (code === TIMEOUT) return LOCATION_TIMEOUT_MESSAGE
  return LOCATION_PERMISSION_MESSAGE
}

/**
 * Requests the device's current coordinates from the browser Geolocation API.
 * Resolves with latitude/longitude or rejects with a user-facing error.
 */
export function requestCurrentLocation(): Promise<NightLightLocation> {
  if (typeof navigator === "undefined" || !navigator.geolocation) {
    return Promise.reject(new Error(LOCATION_UNAVAILABLE_MESSAGE))
  }

  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        }),
      (error) => reject(new Error(getGeolocationErrorMessage(error?.code))),
      { timeout: 10_000 }
    )
  })
}
