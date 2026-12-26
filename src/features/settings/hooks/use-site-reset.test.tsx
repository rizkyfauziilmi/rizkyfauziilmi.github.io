// @vitest-environment jsdom
import { act, renderHook, waitFor } from "@testing-library/react"

import {
  SITE_RESET_ERROR_MESSAGE,
  useSiteReset,
} from "@/features/settings/hooks/use-site-reset"
import { useAuthStore } from "@/store/auth"
import { resumePersistence } from "@/store/storage"
import { useMusicStore } from "@/store/music"

const TEST_PASSWORD_HASH =
  "bd5da0062bd03ed3d2b9a87daa05d2a034fc564314280c2feb7ce5dcd91574c0"
const PASSWORD_PROOF = { method: "password", password: "rizky0806" } as const

const siteDataMock = vi.hoisted(() => ({
  clearSiteData: vi.fn<() => Promise<void>>(),
  reloadPage: vi.fn<() => void>(),
}))

vi.mock("@/lib/system/site-data", () => siteDataMock)

const wallpaperOpsMock = vi.hoisted(() => ({
  waitForPendingWallpaperOperations: vi.fn<() => Promise<void>>(),
  suspendWallpaperOperations: vi.fn<() => void>(),
  resumeWallpaperOperations: vi.fn<() => void>(),
}))

vi.mock("@/lib/wallpapers/opfs", () => wallpaperOpsMock)

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe("useSiteReset", () => {
  beforeEach(() => {
    resumePersistence()
    useAuthStore.setState({
      passwordHash: TEST_PASSWORD_HASH,
      onboarded: true,
    })
    window.localStorage.clear()
    window.sessionStorage.clear()
    siteDataMock.clearSiteData.mockReset().mockResolvedValue(undefined)
    siteDataMock.reloadPage.mockReset()
    wallpaperOpsMock.waitForPendingWallpaperOperations
      .mockReset()
      .mockResolvedValue(undefined)
    wallpaperOpsMock.suspendWallpaperOperations.mockReset()
    wallpaperOpsMock.resumeWallpaperOperations.mockReset()
  })

  afterEach(() => {
    resumePersistence()
  })

  it("waits for pending wallpaper ops, suspends writes, clears data, then reloads", async () => {
    const order: string[] = []
    let persistAttemptDuringReset: string | null = "unset"
    wallpapersOrderSpy(order)
    siteDataMock.clearSiteData.mockImplementation(async () => {
      order.push("clear")
      window.localStorage.clear()
      window.sessionStorage.clear()
      // Simulates a pagehide persistence handler firing after storage was cleared.
      useMusicStore.getState().setPosition(42)
      persistAttemptDuringReset = window.localStorage.getItem("music")
    })
    siteDataMock.reloadPage.mockImplementation(() => {
      order.push("reload")
    })
    const { result } = renderHook(() => useSiteReset())

    await act(async () => {
      await result.current.resetSite(PASSWORD_PROOF)
    })

    expect(order).toEqual(["suspend", "wait", "clear", "reload"])
    expect(persistAttemptDuringReset).toBeNull()
    expect(window.localStorage.length).toBe(0)
    expect(siteDataMock.reloadPage).toHaveBeenCalledTimes(1)
    expect(wallpaperOpsMock.resumeWallpaperOperations).not.toHaveBeenCalled()
    expect(result.current.resetting).toBe(true)
  })

  it("restores persistence and wallpaper operations when reset fails, then allows retry", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {})
    siteDataMock.clearSiteData.mockRejectedValueOnce(new Error("busy"))
    const { result } = renderHook(() => useSiteReset())

    await act(async () => {
      await result.current.resetSite(PASSWORD_PROOF)
    })

    expect(result.current.error).toBe(SITE_RESET_ERROR_MESSAGE)
    expect(result.current.resetting).toBe(false)
    expect(wallpaperOpsMock.resumeWallpaperOperations).toHaveBeenCalledTimes(1)
    expect(siteDataMock.reloadPage).not.toHaveBeenCalled()
    expect(consoleError).toHaveBeenCalled()

    // Persistence works again after the failed reset.
    useMusicStore.getState().setPosition(12.34)
    expect(window.localStorage.getItem("music")).not.toBeNull()

    act(() => result.current.clearError())
    expect(result.current.error).toBeNull()

    siteDataMock.clearSiteData.mockResolvedValueOnce(undefined)
    await act(async () => {
      await result.current.resetSite(PASSWORD_PROOF)
    })
    expect(siteDataMock.reloadPage).toHaveBeenCalledTimes(1)
    consoleError.mockRestore()
  })

  it("ignores duplicate reset requests while one is pending", async () => {
    const pending = deferred<void>()
    siteDataMock.clearSiteData.mockReturnValue(pending.promise)
    const { result } = renderHook(() => useSiteReset())

    let first!: Promise<void>
    let second!: Promise<void>
    act(() => {
      first = result.current.resetSite(PASSWORD_PROOF)
      second = result.current.resetSite(PASSWORD_PROOF)
    })
    await waitFor(() =>
      expect(siteDataMock.clearSiteData).toHaveBeenCalledTimes(1)
    )
    await act(async () => {
      pending.resolve()
      await Promise.all([first, second])
    })

    expect(wallpaperOpsMock.suspendWallpaperOperations).toHaveBeenCalledTimes(1)
    expect(siteDataMock.reloadPage).toHaveBeenCalledTimes(1)
  })

  it("does not update state after unmounting while reset is pending", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {})
    const pending = deferred<void>()
    siteDataMock.clearSiteData.mockReturnValue(pending.promise)
    const { result, unmount } = renderHook(() => useSiteReset())

    let resetPromise!: Promise<void>
    act(() => {
      resetPromise = result.current.resetSite(PASSWORD_PROOF)
    })
    await waitFor(() =>
      expect(siteDataMock.clearSiteData).toHaveBeenCalledTimes(1)
    )
    unmount()
    await act(async () => {
      pending.reject(new Error("failed"))
      await resetPromise
    })

    expect(wallpaperOpsMock.resumeWallpaperOperations).toHaveBeenCalledTimes(1)
    expect(consoleError).toHaveBeenCalled()
    consoleError.mockRestore()
  })

  it("rejects an invalid proof without suspending or clearing site data", async () => {
    const { result } = renderHook(() => useSiteReset())

    await act(async () => {
      await expect(
        result.current.resetSite({ method: "password", password: "wrong" })
      ).rejects.toThrow("Incorrect password")
    })

    expect(result.current.error).toBeNull()
    expect(result.current.resetting).toBe(false)
    expect(wallpaperOpsMock.suspendWallpaperOperations).not.toHaveBeenCalled()
    expect(siteDataMock.clearSiteData).not.toHaveBeenCalled()
    expect(siteDataMock.reloadPage).not.toHaveBeenCalled()
  })

  it("ignores verification failures that settle after unmount", async () => {
    const pending = deferred<void>()
    const spy = vi
      .spyOn(useAuthStore.getState(), "verifyProof")
      .mockReturnValue(pending.promise)
    const { result, unmount } = renderHook(() => useSiteReset())

    let resetPromise!: Promise<void>
    act(() => {
      resetPromise = result.current.resetSite(PASSWORD_PROOF)
    })
    unmount()
    await act(async () => {
      pending.reject(new Error("late"))
      await resetPromise.catch(() => undefined)
    })

    expect(wallpaperOpsMock.suspendWallpaperOperations).not.toHaveBeenCalled()
    expect(siteDataMock.clearSiteData).not.toHaveBeenCalled()
    spy.mockRestore()
  })

  it("finishes resetting when aborted after verification has completed", async () => {
    const controller = new AbortController()
    const pending = deferred<void>()
    siteDataMock.clearSiteData.mockReturnValue(pending.promise)
    const { result } = renderHook(() => useSiteReset())

    let resetPromise!: Promise<void>
    act(() => {
      resetPromise = result.current.resetSite(PASSWORD_PROOF, controller.signal)
    })
    await waitFor(() =>
      expect(siteDataMock.clearSiteData).toHaveBeenCalledTimes(1)
    )
    controller.abort()
    await act(async () => {
      pending.resolve()
      await resetPromise
    })

    expect(siteDataMock.reloadPage).toHaveBeenCalledTimes(1)
    expect(result.current.resetting).toBe(true)
  })

  it("skips resetting when the attempt is aborted during verification", async () => {
    const controller = new AbortController()
    const pending = deferred<void>()
    const spy = vi
      .spyOn(useAuthStore.getState(), "verifyProof")
      .mockReturnValue(pending.promise)
    const { result } = renderHook(() => useSiteReset())

    let resetPromise!: Promise<void>
    act(() => {
      resetPromise = result.current.resetSite(PASSWORD_PROOF, controller.signal)
    })
    controller.abort()
    await act(async () => {
      pending.resolve()
      await resetPromise
    })

    expect(result.current.resetting).toBe(false)
    expect(wallpaperOpsMock.suspendWallpaperOperations).not.toHaveBeenCalled()
    expect(siteDataMock.clearSiteData).not.toHaveBeenCalled()
    spy.mockRestore()
  })
})

function wallpapersOrderSpy(order: string[]) {
  wallpaperOpsMock.suspendWallpaperOperations.mockImplementation(() => {
    order.push("suspend")
  })
  wallpaperOpsMock.waitForPendingWallpaperOperations.mockImplementation(
    async () => {
      order.push("wait")
    }
  )
}
