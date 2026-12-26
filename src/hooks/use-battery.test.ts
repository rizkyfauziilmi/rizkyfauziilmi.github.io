// @vitest-environment jsdom
import { act, renderHook, waitFor } from "@testing-library/react"

import { useBattery } from "@/hooks/use-battery"

type BatteryManagerLike = EventTarget & {
  level: number
  charging: boolean
}

function createManager(level = 0.4, charging = true) {
  return Object.assign(new EventTarget(), { level, charging })
}

function setGetBattery(getBattery?: () => Promise<BatteryManagerLike>): void {
  const nav = navigator as Navigator & {
    getBattery?: () => Promise<BatteryManagerLike>
  }

  if (getBattery) {
    Object.defineProperty(nav, "getBattery", {
      configurable: true,
      value: getBattery,
    })
    return
  }

  delete nav.getBattery
}

describe("useBattery", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    setGetBattery(undefined)
    vi.restoreAllMocks()
  })

  it("reports unsupported when the Battery Status API is unavailable", async () => {
    const { result } = renderHook(() => useBattery())

    await waitFor(() => {
      expect(result.current).toEqual({ status: "unsupported" })
    })
  })

  it("reports unsupported when navigator is absent", async () => {
    vi.stubGlobal("navigator", undefined)

    const { result } = renderHook(() => useBattery())

    await waitFor(() => {
      expect(result.current).toEqual({ status: "unsupported" })
    })
  })

  it("reports unsupported when getBattery throws synchronously", async () => {
    setGetBattery(() => {
      throw new Error("blocked")
    })

    const { result } = renderHook(() => useBattery())

    await waitFor(() => {
      expect(result.current).toEqual({ status: "unsupported" })
    })
  })

  it("reads the initial battery state, reacts to updates, and removes listeners", async () => {
    const manager = createManager()
    const addListener = vi.spyOn(manager, "addEventListener")
    const removeListener = vi.spyOn(manager, "removeEventListener")
    const getBattery = vi.fn(() => Promise.resolve(manager))
    setGetBattery(getBattery)

    const { result, unmount } = renderHook(() => useBattery())
    expect(result.current).toEqual({ status: "loading" })
    expect(getBattery).toHaveBeenCalledTimes(1)

    await waitFor(() => {
      expect(result.current).toEqual({
        status: "supported",
        battery: { level: 0.4, charging: true },
      })
    })
    expect(addListener).toHaveBeenCalledWith(
      "levelchange",
      expect.any(Function)
    )
    expect(addListener).toHaveBeenCalledWith(
      "chargingchange",
      expect.any(Function)
    )

    act(() => {
      manager.level = 0.65
      manager.charging = false
      manager.dispatchEvent(new Event("levelchange"))
    })
    expect(result.current).toEqual({
      status: "supported",
      battery: { level: 0.65, charging: false },
    })

    act(() => {
      manager.charging = true
      manager.dispatchEvent(new Event("chargingchange"))
    })
    expect(result.current).toEqual({
      status: "supported",
      battery: { level: 0.65, charging: true },
    })

    unmount()
    expect(removeListener).toHaveBeenCalledWith(
      "levelchange",
      expect.any(Function)
    )
    expect(removeListener).toHaveBeenCalledWith(
      "chargingchange",
      expect.any(Function)
    )
  })

  it("ignores a resolved battery after unmount", async () => {
    let resolve!: (manager: BatteryManagerLike) => void
    const pending = new Promise<BatteryManagerLike>((next) => {
      resolve = next
    })
    setGetBattery(() => pending)

    const { unmount } = renderHook(() => useBattery())
    unmount()

    const manager = createManager()
    const addListener = vi.spyOn(manager, "addEventListener")
    await act(async () => {
      resolve(manager)
      await pending
    })

    expect(addListener).not.toHaveBeenCalled()
  })

  it("swallows rejected battery requests", async () => {
    setGetBattery(() => Promise.reject(new Error("denied")))

    const { result } = renderHook(() => useBattery())
    await waitFor(() => {
      expect(result.current).toEqual({ status: "unsupported" })
    })
  })

  it("ignores a rejection after unmount", async () => {
    let reject!: (error: Error) => void
    const pending = new Promise<BatteryManagerLike>((_, fail) => {
      reject = fail
    })
    setGetBattery(() => pending)

    const { result, unmount } = renderHook(() => useBattery())
    unmount()

    await act(async () => {
      reject(new Error("late"))
      await pending.catch(() => undefined)
    })
    expect(result.current).toEqual({ status: "loading" })
  })
})
