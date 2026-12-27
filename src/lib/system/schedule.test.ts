import {
  getCustomScheduleState,
  isCustomScheduleValid,
  isWithinSchedule,
  parseClockTime,
} from "@/lib/system/schedule"

describe("schedule helpers", () => {
  it("parses and validates clock times", () => {
    expect(parseClockTime("00:00")).toBe(0)
    expect(parseClockTime("19:00")).toBe(1140)
    expect(parseClockTime("23:59")).toBe(1439)
    expect(parseClockTime("9:00")).toBeNull()
    expect(parseClockTime("24:00")).toBeNull()
    expect(parseClockTime("19:60")).toBeNull()
    expect(parseClockTime("night")).toBeNull()

    expect(isCustomScheduleValid("19:00", "nope")).toBe(false)
    expect(isCustomScheduleValid("nope", "06:00")).toBe(false)
    expect(isCustomScheduleValid("19:00", "19:00")).toBe(false)
    expect(isCustomScheduleValid("19:00", "06:00")).toBe(true)
  })

  it("evaluates same-day and overnight schedule windows", () => {
    expect(isWithinSchedule(600, 600, 600)).toBe(false)
    expect(isWithinSchedule(539, 540, 1020)).toBe(false)
    expect(isWithinSchedule(540, 540, 1020)).toBe(true)
    expect(isWithinSchedule(1020, 540, 1020)).toBe(false)

    expect(isWithinSchedule(1140, 1140, 360)).toBe(true)
    expect(isWithinSchedule(1380, 1140, 360)).toBe(true)
    expect(isWithinSchedule(360, 1140, 360)).toBe(false)
    expect(isWithinSchedule(300, 1140, 360)).toBe(true)
    expect(isWithinSchedule(720, 1140, 360)).toBe(false)
  })

  it("computes custom schedule state and next transitions", () => {
    expect(
      getCustomScheduleState(new Date(2026, 0, 1), "bad", "06:00")
    ).toBeNull()
    expect(
      getCustomScheduleState(new Date(2026, 0, 1), "19:00", "bad")
    ).toBeNull()
    expect(
      getCustomScheduleState(new Date(2026, 0, 1), "19:00", "19:00")
    ).toBeNull()

    expect(
      getCustomScheduleState(new Date(2026, 0, 1, 18, 0), "19:00", "06:00")
    ).toEqual({
      active: false,
      nextTransition: new Date(2026, 0, 1, 19, 0),
    })
    expect(
      getCustomScheduleState(new Date(2026, 0, 1, 20, 0), "19:00", "06:00")
    ).toEqual({
      active: true,
      nextTransition: new Date(2026, 0, 2, 6, 0),
    })
    expect(
      getCustomScheduleState(new Date(2026, 0, 1, 5, 0), "19:00", "06:00")
    ).toEqual({
      active: true,
      nextTransition: new Date(2026, 0, 1, 6, 0),
    })
    expect(
      getCustomScheduleState(new Date(2026, 0, 1, 19, 0), "19:00", "06:00")
    ).toEqual({
      active: true,
      nextTransition: new Date(2026, 0, 2, 6, 0),
    })
    expect(
      getCustomScheduleState(new Date(2026, 0, 1, 6, 0), "19:00", "06:00")
    ).toEqual({
      active: false,
      nextTransition: new Date(2026, 0, 1, 19, 0),
    })

    expect(
      getCustomScheduleState(new Date(2026, 0, 1, 10, 0), "09:00", "17:00")
    ).toEqual({
      active: true,
      nextTransition: new Date(2026, 0, 1, 17, 0),
    })
    expect(
      getCustomScheduleState(new Date(2026, 0, 1, 18, 0), "09:00", "17:00")
    ).toEqual({
      active: false,
      nextTransition: new Date(2026, 0, 2, 9, 0),
    })
  })
})
