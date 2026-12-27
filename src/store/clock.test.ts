// @vitest-environment jsdom
import {
  getClockNow,
  getDateFormat,
  getShowSeconds,
  getTimeFormat,
  useClockStore,
} from "@/store/clock"

describe("clock store", () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it("switches formats without changing the timestamp", () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 0, 1, 12, 0))
    const before = getClockNow()

    useClockStore.getState().setTimeFormat("12h")
    expect(getClockNow()).toBe(before)
    expect(useClockStore.getState().timeFormat).toBe("12h")
    expect(getTimeFormat()).toBe("12h")
    expect(useClockStore.getState().clockMode).toBe("automatic")

    useClockStore.getState().setTimeFormat("12h")
    expect(useClockStore.getState().timeFormat).toBe("12h")
    useClockStore.getState().setAutomaticTime()
    expect(useClockStore.getState()).toMatchObject({
      timeFormat: "12h",
      clockMode: "automatic",
      manualOffsetMs: 0,
    })
  })

  it("toggles seconds display and persists it", () => {
    useClockStore.getState().setShowSeconds(true)
    expect(useClockStore.getState().showSeconds).toBe(true)
    expect(getShowSeconds()).toBe(true)
    useClockStore.getState().setShowSeconds(true)
    expect(useClockStore.getState().showSeconds).toBe(true)

    const persisted = JSON.parse(
      window.localStorage.getItem("clock") ?? "{}"
    ) as { state?: Record<string, unknown> }
    expect(persisted.state).toMatchObject({
      showSeconds: true,
      timeFormat: "24h",
      dateFormat: "dd MMM yyyy",
    })

    useClockStore.getState().setShowSeconds(false)
    expect(useClockStore.getState().showSeconds).toBe(false)
    expect(getShowSeconds()).toBe(false)
  })

  it("validates and stores custom date formats", () => {
    expect(useClockStore.getState().setDateFormat("  yyyy-MM-dd  ")).toBe(true)
    expect(useClockStore.getState().dateFormat).toBe("yyyy-MM-dd")
    expect(getDateFormat()).toBe("yyyy-MM-dd")

    expect(useClockStore.getState().setDateFormat("yyyy-MM-dd")).toBe(true)
    expect(useClockStore.getState().setDateFormat("YYYY")).toBe(false)
    expect(useClockStore.getState().setDateFormat("")).toBe(false)
    expect(useClockStore.getState().dateFormat).toBe("yyyy-MM-dd")
  })

  it("applies and clears a manual offset that keeps advancing", () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 0, 1, 10, 0, 0))

    expect(
      useClockStore.getState().setManualTime(new Date(2026, 0, 2, 16, 30, 0))
    ).toBe(true)
    expect(new Date(getClockNow())).toEqual(new Date(2026, 0, 2, 16, 30, 0))

    vi.setSystemTime(new Date(2026, 0, 1, 10, 5, 0))
    expect(new Date(getClockNow())).toEqual(new Date(2026, 0, 2, 16, 35, 0))

    useClockStore.getState().setAutomaticTime()
    expect(new Date(getClockNow())).toEqual(new Date(2026, 0, 1, 10, 5, 0))
    expect(useClockStore.getState().manualOffsetMs).toBe(0)
    useClockStore.getState().setAutomaticTime()

    useClockStore.getState().setManualTime(new Date(2026, 0, 2, 16, 30, 0))
    const persisted = JSON.parse(
      window.localStorage.getItem("clock") ?? "{}"
    ) as {
      state?: Record<string, unknown>
    }
    expect(persisted.state).toMatchObject({
      clockMode: "manual",
      timeFormat: "24h",
      dateFormat: "dd MMM yyyy",
    })
    expect(persisted.state).not.toHaveProperty("setManualTime")
  })

  it("rejects invalid manual targets without changing mode", () => {
    useClockStore.getState().setAutomaticTime()
    expect(useClockStore.getState().setManualTime(new Date(Number.NaN))).toBe(
      false
    )
    expect(useClockStore.getState().clockMode).toBe("automatic")
  })

  it("applies batched clock preferences atomically", () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 0, 1, 10, 0, 0))
    const store = useClockStore.getState()

    expect(
      store.applyClockPreferences({
        timeFormat: "12h",
        showSeconds: true,
        dateFormat: "yyyy-MM-dd",
        clockMode: "automatic",
      })
    ).toBe(true)
    expect(useClockStore.getState()).toMatchObject({
      timeFormat: "12h",
      showSeconds: true,
      dateFormat: "yyyy-MM-dd",
      clockMode: "automatic",
      manualOffsetMs: 0,
    })

    expect(
      useClockStore.getState().applyClockPreferences({
        timeFormat: "24h",
        dateFormat: "YYYY",
        clockMode: "manual",
      })
    ).toBe(false)
    expect(
      useClockStore.getState().applyClockPreferences({
        timeFormat: "24h",
        clockMode: "manual",
      })
    ).toBe(false)
    expect(
      useClockStore.getState().applyClockPreferences({
        timeFormat: "24h",
        clockMode: "manual",
        manualTarget: new Date(Number.NaN),
      })
    ).toBe(false)
    expect(useClockStore.getState()).toMatchObject({
      timeFormat: "12h",
      showSeconds: true,
      dateFormat: "yyyy-MM-dd",
      clockMode: "automatic",
    })

    expect(
      useClockStore.getState().applyClockPreferences({
        timeFormat: "24h",
        dateFormat: "dd/MM/yyyy",
        clockMode: "manual",
        manualTarget: new Date(2026, 0, 2, 8, 15, 0),
      })
    ).toBe(true)
    expect(useClockStore.getState()).toMatchObject({
      timeFormat: "24h",
      showSeconds: true,
      dateFormat: "dd/MM/yyyy",
      clockMode: "manual",
    })
    expect(new Date(getClockNow())).toEqual(new Date(2026, 0, 2, 8, 15, 0))
  })

  it("retains the active date format and seconds choice when batched updates omit them", () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 0, 1, 10, 0, 0))
    const store = useClockStore.getState()

    expect(store.setDateFormat("yyyy-MM-dd")).toBe(true)
    store.setShowSeconds(true)
    expect(
      store.applyClockPreferences({
        timeFormat: "12h",
        clockMode: "automatic",
      })
    ).toBe(true)
    expect(useClockStore.getState()).toMatchObject({
      timeFormat: "12h",
      showSeconds: true,
      dateFormat: "yyyy-MM-dd",
      clockMode: "automatic",
      manualOffsetMs: 0,
    })

    expect(
      store.applyClockPreferences({
        timeFormat: "24h",
        clockMode: "manual",
        manualTarget: new Date(2026, 0, 2, 8, 15, 0),
      })
    ).toBe(true)
    expect(useClockStore.getState()).toMatchObject({
      timeFormat: "24h",
      showSeconds: true,
      dateFormat: "yyyy-MM-dd",
      clockMode: "manual",
    })
    useClockStore.getState().setAutomaticTime()
    vi.useRealTimers()
  })

  it("rehydrates persisted preferences and migrates older versions", async () => {
    window.localStorage.setItem(
      "clock",
      JSON.stringify({
        state: {
          timeFormat: "12h",
          dateFormat: " yyyy-MM-dd ",
          clockMode: "manual",
          manualOffsetMs: 5_000,
        },
        version: 2,
      })
    )
    await useClockStore.persist.rehydrate()
    expect(useClockStore.getState()).toMatchObject({
      timeFormat: "12h",
      showSeconds: false,
      dateFormat: "yyyy-MM-dd",
      clockMode: "manual",
      manualOffsetMs: 5_000,
    })

    window.localStorage.setItem(
      "clock",
      JSON.stringify({
        state: {
          timeFormat: "12h",
          clockMode: "manual",
          manualOffsetMs: 5_000,
        },
        version: 1,
      })
    )
    await useClockStore.persist.rehydrate()
    expect(useClockStore.getState()).toMatchObject({
      timeFormat: "12h",
      showSeconds: false,
      dateFormat: "dd MMM yyyy",
      clockMode: "manual",
      manualOffsetMs: 5_000,
    })

    window.localStorage.setItem(
      "clock",
      JSON.stringify({
        state: {
          timeFormat: "12h",
          showSeconds: true,
          dateFormat: "yyyy-MM-dd",
          clockMode: "automatic",
          manualOffsetMs: 0,
        },
        version: 3,
      })
    )
    await useClockStore.persist.rehydrate()
    expect(useClockStore.getState()).toMatchObject({
      timeFormat: "12h",
      showSeconds: true,
      dateFormat: "yyyy-MM-dd",
      clockMode: "automatic",
    })

    window.localStorage.setItem(
      "clock",
      JSON.stringify({
        state: {
          timeFormat: "bad",
          showSeconds: "yes",
          dateFormat: "bad",
          clockMode: "manual",
          manualOffsetMs: null,
        },
        version: 3,
      })
    )
    await useClockStore.persist.rehydrate()
    expect(useClockStore.getState()).toMatchObject({
      timeFormat: "24h",
      showSeconds: false,
      dateFormat: "dd MMM yyyy",
      clockMode: "automatic",
      manualOffsetMs: 0,
    })
  })
})
