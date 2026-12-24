// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react"

import { useSyntheticLoad } from "@/features/browser/hooks/use-synthetic-load"

describe("useSyntheticLoad", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("renders immediately when there is no delay", () => {
    const onLoaded = vi.fn()
    const { result } = renderHook(() => useSyntheticLoad("cached", 0, onLoaded))

    expect(result.current).toBe(false)
    expect(vi.getTimerCount()).toBe(0)
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(onLoaded).not.toHaveBeenCalled()
  })

  it("shows loading until the delay elapses and resets on key changes", () => {
    const firstLoaded = vi.fn()
    const { result, rerender } = renderHook(
      ({ onLoaded }: { onLoaded: () => void }) =>
        useSyntheticLoad("page-1", 250, onLoaded),
      { initialProps: { onLoaded: firstLoaded } }
    )

    expect(result.current).toBe(true)

    const secondLoaded = vi.fn()
    rerender({ onLoaded: secondLoaded })
    act(() => {
      vi.advanceTimersByTime(249)
    })
    expect(result.current).toBe(true)
    expect(secondLoaded).not.toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(result.current).toBe(false)
    expect(secondLoaded).toHaveBeenCalledTimes(1)
    expect(firstLoaded).not.toHaveBeenCalled()

    rerender({ onLoaded: secondLoaded })
    expect(result.current).toBe(false)
    act(() => {
      vi.advanceTimersByTime(250)
    })
    expect(secondLoaded).toHaveBeenCalledTimes(1)
  })

  it("resets loading when the key changes and clears timers on unmount", () => {
    const onLoaded = vi.fn()
    const clearTimeout = vi.spyOn(window, "clearTimeout")
    const { result, rerender, unmount } = renderHook(
      ({ keyName }: { keyName: string }) =>
        useSyntheticLoad(keyName, 100, onLoaded),
      { initialProps: { keyName: "a" } }
    )

    expect(result.current).toBe(true)
    rerender({ keyName: "b" })
    expect(result.current).toBe(true)
    expect(clearTimeout).toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(100)
    })
    expect(result.current).toBe(false)
    expect(onLoaded).toHaveBeenCalledTimes(1)

    rerender({ keyName: "c" })
    expect(result.current).toBe(true)
    unmount()
    expect(vi.getTimerCount()).toBe(0)
    clearTimeout.mockRestore()
  })
})
