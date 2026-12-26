// @vitest-environment jsdom
import {
  LOCATION_PERMISSION_MESSAGE,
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

  it("rejects with a permission message when geolocation fails", async () => {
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
})
