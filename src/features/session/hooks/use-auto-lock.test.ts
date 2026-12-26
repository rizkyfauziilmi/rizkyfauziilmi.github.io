// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react"

import { useAutoLock } from "@/features/session/hooks/use-auto-lock"
import {
  DEFAULT_AUTO_LOCK_MINUTES,
  autoLockTimeoutMs,
} from "@/lib/session/session"
import { useSessionStore } from "@/store/session"
import { useSettingsStore } from "@/store/settings"

const AUTO_LOCK_MS = autoLockTimeoutMs(DEFAULT_AUTO_LOCK_MINUTES)

function setScreen(screen: "desktop" | "lock" | "logout" | "shutdown") {
  useSessionStore.setState({ screen })
}

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    value: state,
  })
}

describe("useAutoLock", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(10_000_000)
    window.localStorage.clear()
    setVisibility("visible")
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it("locks immediately when the stored activity already expired", () => {
    setScreen("desktop")
    window.localStorage.setItem(
      "auto-lock-activity",
      String(Date.now() - AUTO_LOCK_MS)
    )

    renderHook(() => useAutoLock())

    expect(useSessionStore.getState().screen).toBe("lock")
  })

  it("locks after the idle timeout and persists the initial activity", () => {
    setScreen("desktop")
    renderHook(() => useAutoLock())

    expect(window.localStorage.getItem("auto-lock-activity")).toBe(
      String(Date.now())
    )

    act(() => {
      vi.advanceTimersByTime(AUTO_LOCK_MS - 1)
    })
    expect(useSessionStore.getState().screen).toBe("desktop")

    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(useSessionStore.getState().screen).toBe("lock")
  })

  it("throttles activity writes and re-arms the timeout correctly", () => {
    setScreen("desktop")
    renderHook(() => useAutoLock())

    act(() => {
      vi.advanceTimersByTime(500)
      window.dispatchEvent(new Event("pointerdown"))
    })
    // Throttled inside the first second: no write.
    expect(window.localStorage.getItem("auto-lock-activity")).toBe(
      String(Date.now() - 500)
    )

    act(() => {
      vi.advanceTimersByTime(2000)
      window.dispatchEvent(new Event("keydown"))
    })
    expect(window.localStorage.getItem("auto-lock-activity")).toBe(
      String(Date.now())
    )

    // Original timer fires before the new timeout and re-arms.
    act(() => {
      vi.advanceTimersByTime(AUTO_LOCK_MS - 500)
    })
    expect(useSessionStore.getState().screen).toBe("desktop")

    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(useSessionStore.getState().screen).toBe("lock")
  })

  it("re-arms when the timer fires before the activity expires", () => {
    setScreen("desktop")
    renderHook(() => useAutoLock())

    // Update lastActivity at 500ms without re-arming (throttled write).
    act(() => {
      vi.advanceTimersByTime(500)
      window.dispatchEvent(new Event("wheel"))
    })
    expect(window.localStorage.getItem("auto-lock-activity")).toBe(
      String(Date.now() - 500)
    )

    // Original timer at 15min fires; 14m59.5s elapsed, so it re-arms for 500ms.
    act(() => {
      vi.advanceTimersByTime(AUTO_LOCK_MS - 500)
    })
    expect(useSessionStore.getState().screen).toBe("desktop")

    act(() => {
      vi.advanceTimersByTime(499)
    })
    expect(useSessionStore.getState().screen).toBe("desktop")

    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(useSessionStore.getState().screen).toBe("lock")
  })

  it("does not run outside the desktop or while caffeine is enabled", () => {
    setScreen("lock")
    const { rerender } = renderHook(() => useAutoLock())
    expect(window.localStorage.getItem("auto-lock-activity")).toBeNull()

    act(() => {
      setScreen("desktop")
      useSettingsStore.setState({ caffeine: true })
    })
    rerender()

    act(() => {
      vi.advanceTimersByTime(AUTO_LOCK_MS * 2)
    })
    expect(useSessionStore.getState().screen).toBe("desktop")
    expect(window.localStorage.getItem("auto-lock-activity")).toBeNull()
  })

  it("restarts the idle window when caffeine is turned off", () => {
    setScreen("desktop")
    useSettingsStore.setState({ caffeine: true })
    const { rerender } = renderHook(() => useAutoLock())

    act(() => {
      vi.advanceTimersByTime(5000)
      useSettingsStore.setState({ caffeine: false })
    })
    rerender()

    expect(window.localStorage.getItem("auto-lock-activity")).toBe(
      String(Date.now())
    )

    act(() => {
      vi.advanceTimersByTime(AUTO_LOCK_MS)
    })
    expect(useSessionStore.getState().screen).toBe("lock")
  })

  it("locks on visibility return when idle time expired", () => {
    setScreen("desktop")
    renderHook(() => useAutoLock())

    act(() => {
      vi.setSystemTime(Date.now() + AUTO_LOCK_MS)
    })

    setVisibility("hidden")
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"))
    })
    expect(useSessionStore.getState().screen).toBe("desktop")

    setVisibility("visible")
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"))
    })
    expect(useSessionStore.getState().screen).toBe("lock")
  })

  it("re-arms on visibility return when still within the idle window", () => {
    setScreen("desktop")
    renderHook(() => useAutoLock())

    // Timer cleared by advancing hidden? Simulate background throttling by
    // advancing system time while the timer has not fired.
    act(() => {
      vi.setSystemTime(Date.now() + 5000)
      document.dispatchEvent(new Event("visibilitychange"))
    })

    act(() => {
      vi.advanceTimersByTime(AUTO_LOCK_MS - 5000)
    })
    expect(useSessionStore.getState().screen).toBe("lock")
  })

  it("uses the configured auto-lock duration instead of the default", () => {
    setScreen("desktop")
    useSettingsStore.setState({ autoLockMinutes: 5 })
    renderHook(() => useAutoLock())

    const shortTimeout = autoLockTimeoutMs(5)
    act(() => {
      vi.advanceTimersByTime(shortTimeout - 1)
    })
    expect(useSessionStore.getState().screen).toBe("desktop")

    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(useSessionStore.getState().screen).toBe("lock")
  })

  it("re-arms from the latest remembered activity when the duration changes", () => {
    setScreen("desktop")
    const { rerender } = renderHook(() => useAutoLock())

    // Activity inside the throttle window stays in memory without a write.
    act(() => {
      vi.advanceTimersByTime(500)
      window.dispatchEvent(new Event("keydown"))
    })
    expect(window.localStorage.getItem("auto-lock-activity")).toBe(
      String(Date.now() - 500)
    )

    act(() => {
      useSettingsStore.setState({ autoLockMinutes: 30 })
    })
    rerender()

    const timeout = autoLockTimeoutMs(30)
    act(() => {
      vi.advanceTimersByTime(timeout - 1)
    })
    expect(useSessionStore.getState().screen).toBe("desktop")

    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(useSessionStore.getState().screen).toBe("lock")
  })

  it("shortening the duration locks immediately when idle time already exceeds it", () => {
    setScreen("desktop")
    const { rerender } = renderHook(() => useAutoLock())

    act(() => {
      vi.advanceTimersByTime(autoLockTimeoutMs(5) + 1000)
      useSettingsStore.setState({ autoLockMinutes: 5 })
    })
    rerender()

    expect(useSessionStore.getState().screen).toBe("lock")
  })

  it("does not arm while caffeine is enabled even after changing duration", () => {
    setScreen("desktop")
    useSettingsStore.setState({ caffeine: true })
    const { rerender } = renderHook(() => useAutoLock())

    act(() => {
      useSettingsStore.setState({ autoLockMinutes: 5 })
    })
    rerender()

    act(() => {
      vi.advanceTimersByTime(autoLockTimeoutMs(5) * 2)
    })
    expect(useSessionStore.getState().screen).toBe("desktop")
    expect(window.localStorage.getItem("auto-lock-activity")).toBeNull()
  })

  it("cleans up listeners and timers on unmount", () => {
    setScreen("desktop")
    const removeWindow = vi.spyOn(window, "removeEventListener")
    const removeDocument = vi.spyOn(document, "removeEventListener")
    const { unmount } = renderHook(() => useAutoLock())

    unmount()

    expect(removeWindow).toHaveBeenCalledWith(
      "pointerdown",
      expect.any(Function),
      true
    )
    expect(removeDocument).toHaveBeenCalledWith(
      "visibilitychange",
      expect.any(Function)
    )

    act(() => {
      vi.advanceTimersByTime(AUTO_LOCK_MS * 2)
    })
    expect(useSessionStore.getState().screen).toBe("desktop")
  })
})
