// @vitest-environment jsdom
import { act, renderHook, waitFor } from "@testing-library/react"

import { useFingerprintSupport } from "@/hooks/use-fingerprint-support"

const fingerprintMock = vi.hoisted(() => ({
  isFingerprintUnlockSupported: vi.fn<() => Promise<boolean>>(),
}))

vi.mock("@/lib/session/fingerprint", () => fingerprintMock)

describe("useFingerprintSupport", () => {
  beforeEach(() => {
    fingerprintMock.isFingerprintUnlockSupported.mockReset()
  })

  it("starts checking and resolves supported availability", async () => {
    fingerprintMock.isFingerprintUnlockSupported.mockResolvedValue(true)

    const { result } = renderHook(() => useFingerprintSupport())
    expect(result.current).toBe("checking")

    await waitFor(() => {
      expect(result.current).toBe("supported")
    })
  })

  it("reports unsupported when unavailable or rejected", async () => {
    fingerprintMock.isFingerprintUnlockSupported.mockResolvedValue(false)

    const unavailable = renderHook(() => useFingerprintSupport())
    await waitFor(() => {
      expect(unavailable.result.current).toBe("unsupported")
    })
    unavailable.unmount()

    fingerprintMock.isFingerprintUnlockSupported.mockRejectedValue(
      new Error("blocked")
    )
    const rejected = renderHook(() => useFingerprintSupport())
    await waitFor(() => {
      expect(rejected.result.current).toBe("unsupported")
    })
  })

  it("ignores a late result after unmount", async () => {
    let resolve!: (available: boolean) => void
    const pending = new Promise<boolean>((next) => {
      resolve = next
    })
    fingerprintMock.isFingerprintUnlockSupported.mockReturnValue(pending)

    const { result, unmount } = renderHook(() => useFingerprintSupport())
    unmount()

    await act(async () => {
      resolve(true)
      await pending
    })

    expect(result.current).toBe("checking")
  })
})
