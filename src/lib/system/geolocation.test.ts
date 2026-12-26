// @vitest-environment jsdom
import {
  LOCATION_PERMISSION_MESSAGE,
  LOCATION_POSITION_UNAVAILABLE_MESSAGE,
  LOCATION_TIMEOUT_MESSAGE,
  LOCATION_UNAVAILABLE_MESSAGE,
  requestCurrentLocation,
} from "@/lib/system/geolocation"

afterEach(() => {
  vi.unstubAllGlobals()
})

describe("requestCurrentLocation", () => {
  it("rejects when navigator or geolocation is unavailable", async () => {
    vi.stubGlobal("navigator", undefined)
    await expect(requestCurrentLocation()).rejects.toThrow(
      LOCATION_UNAVAILABLE_MESSAGE
    )

    vi.stubGlobal("navigator", {})
    await expect(requestCurrentLocation()).rejects.toThrow(
      LOCATION_UNAVAILABLE_MESSAGE
    )
  })

  it("resolves coordinates from the geolocation success callback", async () => {
    const getCurrentPosition = vi.fn((success: PositionCallback) => {
      success({
        coords: {
          latitude: 1.5,
          longitude: 2.5,
        },
      } as GeolocationPosition)
    })
    vi.stubGlobal("navigator", { geolocation: { getCurrentPosition } })

    await expect(requestCurrentLocation()).resolves.toEqual({
      latitude: 1.5,
      longitude: 2.5,
    })
    expect(getCurrentPosition).toHaveBeenCalledWith(
      expect.any(Function),
      expect.any(Function),
      { timeout: 10_000 }
    )
  })

  it("rejects with a permission message when permission is denied", async () => {
    const getCurrentPosition = vi.fn(
      (_success: PositionCallback, error?: PositionErrorCallback) => {
        error?.({ code: 1 } as GeolocationPositionError)
      }
    )
    vi.stubGlobal("navigator", { geolocation: { getCurrentPosition } })

    await expect(requestCurrentLocation()).rejects.toThrow(
      LOCATION_PERMISSION_MESSAGE
    )
  })

  it("rejects with a provider message when the position is unavailable", async () => {
    const getCurrentPosition = vi.fn(
      (_success: PositionCallback, error?: PositionErrorCallback) => {
        error?.({ code: 2 } as GeolocationPositionError)
      }
    )
    vi.stubGlobal("navigator", { geolocation: { getCurrentPosition } })

    await expect(requestCurrentLocation()).rejects.toThrow(
      LOCATION_POSITION_UNAVAILABLE_MESSAGE
    )
  })

  it("rejects with a timeout message when the request times out", async () => {
    const getCurrentPosition = vi.fn(
      (_success: PositionCallback, error?: PositionErrorCallback) => {
        error?.({ code: 3 } as GeolocationPositionError)
      }
    )
    vi.stubGlobal("navigator", { geolocation: { getCurrentPosition } })

    await expect(requestCurrentLocation()).rejects.toThrow(
      LOCATION_TIMEOUT_MESSAGE
    )
  })

  it("falls back to the permission message for unknown errors", async () => {
    const getCurrentPosition = vi.fn(
      (_success: PositionCallback, error?: PositionErrorCallback) => {
        error?.({ code: 0 } as GeolocationPositionError)
      }
    )
    vi.stubGlobal("navigator", { geolocation: { getCurrentPosition } })

    await expect(requestCurrentLocation()).rejects.toThrow(
      LOCATION_PERMISSION_MESSAGE
    )
  })
})
