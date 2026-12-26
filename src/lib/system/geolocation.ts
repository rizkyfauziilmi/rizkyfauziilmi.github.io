import type { NightLightLocation } from "@/lib/system/night-light"

/** Error message shown when the browser lacks geolocation support. */
export const LOCATION_UNAVAILABLE_MESSAGE =
  "Location is not available in this browser."
/** Error message shown when location permission is denied or fails. */
export const LOCATION_PERMISSION_MESSAGE =
  "Location access is required to calculate sunrise and sunset."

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
      () => reject(new Error(LOCATION_PERMISSION_MESSAGE)),
      { timeout: 10_000 }
    )
  })
}
