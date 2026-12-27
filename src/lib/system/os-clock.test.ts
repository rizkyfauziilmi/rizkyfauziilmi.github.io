import {
  DEFAULT_CLOCK_PREFERENCES,
  createLocalDateTime,
  createLocalDateTimeFromDay,
  getManualOffset,
  normalizeClockPreferences,
  resolveClockNow,
} from "@/lib/system/os-clock"

describe("OS clock helpers", () => {
  it("normalizes invalid or incomplete persisted preferences", () => {
    expect(normalizeClockPreferences(null)).toEqual(DEFAULT_CLOCK_PREFERENCES)
    expect(
      normalizeClockPreferences({
        timeFormat: "12h",
        clockMode: "manual",
        manualOffsetMs: Number.NaN,
      })
    ).toEqual({ ...DEFAULT_CLOCK_PREFERENCES, timeFormat: "12h" })
    expect(
      normalizeClockPreferences({
        timeFormat: "invalid",
        clockMode: "manual",
        manualOffsetMs: 60_000,
      })
    ).toEqual({
      ...DEFAULT_CLOCK_PREFERENCES,
      clockMode: "manual",
      manualOffsetMs: 60_000,
    })
    expect(
      normalizeClockPreferences({
        timeFormat: "24h",
        clockMode: "automatic",
        manualOffsetMs: 60_000,
      })
    ).toEqual(DEFAULT_CLOCK_PREFERENCES)
  })

  it("normalizes custom date formats and falls back to the default", () => {
    expect(
      normalizeClockPreferences({
        timeFormat: "24h",
        dateFormat: "  yyyy-MM-dd  ",
        clockMode: "automatic",
        manualOffsetMs: 0,
      })
    ).toEqual({
      ...DEFAULT_CLOCK_PREFERENCES,
      dateFormat: "yyyy-MM-dd",
    })
    expect(
      normalizeClockPreferences({
        timeFormat: "24h",
        dateFormat: "YYYY",
        clockMode: "automatic",
        manualOffsetMs: 0,
      })
    ).toEqual(DEFAULT_CLOCK_PREFERENCES)
  })

  it("normalizes the show-seconds preference in both clock modes", () => {
    expect(
      normalizeClockPreferences({
        showSeconds: true,
        clockMode: "automatic",
      })
    ).toEqual({ ...DEFAULT_CLOCK_PREFERENCES, showSeconds: true })
    expect(
      normalizeClockPreferences({
        timeFormat: "12h",
        showSeconds: true,
        clockMode: "manual",
        manualOffsetMs: 60_000,
      })
    ).toEqual({
      ...DEFAULT_CLOCK_PREFERENCES,
      timeFormat: "12h",
      showSeconds: true,
      clockMode: "manual",
      manualOffsetMs: 60_000,
    })
    expect(
      normalizeClockPreferences({
        showSeconds: "yes",
        clockMode: "automatic",
      })
    ).toEqual(DEFAULT_CLOCK_PREFERENCES)
  })

  it("resolves automatic and manually offset wall clocks", () => {
    const realNow = new Date(2026, 11, 27, 10, 0).getTime()
    expect(
      resolveClockNow({ clockMode: "automatic", manualOffsetMs: 0 }, realNow)
    ).toBe(realNow)
    expect(
      resolveClockNow({ clockMode: "manual", manualOffsetMs: 90_000 }, realNow)
    ).toBe(realNow + 90_000)
    expect(
      resolveClockNow(
        { clockMode: "manual", manualOffsetMs: Number.POSITIVE_INFINITY },
        realNow
      )
    ).toBe(realNow)
    const maxDate = 8.64e15
    expect(
      resolveClockNow({ clockMode: "manual", manualOffsetMs: maxDate }, maxDate)
    ).toBe(maxDate)
  })

  it("computes offsets for local manual times and advances with real time", () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 27, 10, 0, 30))
    const target = createLocalDateTime({
      year: 2027,
      month: 1,
      day: 3,
      hour: 21,
      minute: 45,
    })
    expect(target).not.toBeNull()
    const offset = getManualOffset(target!)
    expect(offset).toEqual(expect.any(Number))

    vi.setSystemTime(new Date(2026, 11, 27, 10, 1, 30))
    expect(
      new Date(
        resolveClockNow(
          { clockMode: "manual", manualOffsetMs: offset! },
          Date.now()
        )
      )
    ).toEqual(new Date(2027, 0, 3, 21, 46, 0))
    vi.useRealTimers()
  })

  it("rejects invalid date rollovers and invalid targets", () => {
    expect(
      createLocalDateTime({
        year: 2026,
        month: 2,
        day: 31,
        hour: 10,
        minute: 0,
      })
    ).toBeNull()
    expect(
      createLocalDateTime({
        year: 2026,
        month: 1,
        day: 1,
        hour: 24,
        minute: 0,
      })
    ).toBeNull()
    expect(
      createLocalDateTime({
        year: 2026,
        month: 13,
        day: 1,
        hour: 0,
        minute: 0,
      })
    ).toBeNull()
    expect(
      createLocalDateTime({
        year: 2026,
        month: 1,
        day: 1,
        hour: 0,
        minute: 60,
      })
    ).toBeNull()
    expect(
      createLocalDateTime({
        year: 2026,
        month: 1,
        day: 1.5,
        hour: 0,
        minute: 0,
      })
    ).toBeNull()
    expect(getManualOffset(new Date(Number.NaN), Date.now())).toBeNull()
    expect(getManualOffset(new Date(), Number.NaN)).toBeNull()
  })

  it("combines picker days with canonical times", () => {
    expect(createLocalDateTimeFromDay(new Date(2026, 11, 27), "09:05")).toEqual(
      new Date(2026, 11, 27, 9, 5)
    )
    expect(createLocalDateTimeFromDay(new Date(Number.NaN), "09:05")).toBeNull()
    expect(createLocalDateTimeFromDay(new Date(2026, 11, 27), "bad")).toBeNull()
  })
})
