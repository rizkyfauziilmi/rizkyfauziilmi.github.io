// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react"

import { useIsMobile } from "@/hooks/use-mobile"

describe("useIsMobile", () => {
  const originalMatchMedia = window.matchMedia

  afterEach(() => {
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: originalMatchMedia,
    })
  })

  it("tracks viewport media query changes and cleans up its listener", () => {
    let matches = true
    const listeners = new Set<() => void>()
    const mediaQuery = {
      get matches() {
        return matches
      },
      media: "(max-width: 767px)",
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn((event: string, listener: () => void) => {
        if (event === "change") listeners.add(listener)
      }),
      removeEventListener: vi.fn((event: string, listener: () => void) => {
        if (event === "change") listeners.delete(listener)
      }),
      dispatchEvent: vi.fn(),
    }
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: vi.fn(() => mediaQuery as unknown as MediaQueryList),
    })

    const { result, unmount } = renderHook(() => useIsMobile())
    expect(result.current).toBe(true)

    act(() => {
      matches = false
      for (const listener of listeners) listener()
    })
    expect(result.current).toBe(false)

    unmount()
    expect(mediaQuery.removeEventListener).toHaveBeenCalledWith(
      "change",
      expect.any(Function)
    )
  })
})
