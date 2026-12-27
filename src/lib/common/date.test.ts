import {
  formatClockTime,
  formatReleaseDate,
  formatSelectedDate,
  formatSessionTime,
  formatTime,
  formatTriggerLabel,
  formatWeekdayName,
} from "@/lib/common/date"

describe("date formatters", () => {
  const date = new Date(2026, 11, 24, 9, 5, 7)

  it("formats 24-hour clocks, triggers, and selection labels", () => {
    expect(formatTime(date)).toBe("09:05:07")
    expect(formatTriggerLabel(date)).toBe("24 Dec, 09:05")
    expect(formatSelectedDate(date)).toBe("Thursday 24 December 2026")
    expect(formatWeekdayName(date)).toBe("Thu")
  })

  it("formats 12-hour clocks with correct midnight and noon periods", () => {
    expect(formatClockTime(date, "12h")).toBe("9:05 AM")
    expect(formatTime(date, "12h")).toBe("9:05:07 AM")
    expect(formatTriggerLabel(date, "12h")).toBe("24 Dec, 9:05 AM")
    expect(formatClockTime(new Date(2026, 0, 1, 0, 5), "12h")).toBe("12:05 AM")
    expect(formatClockTime(new Date(2026, 0, 1, 12, 5), "12h")).toBe("12:05 PM")
    expect(formatClockTime(new Date(2026, 0, 1, 21, 30), "24h")).toBe("21:30")
  })

  it("formats session timestamps in the selected time format", () => {
    expect(formatSessionTime(date, "12h")).toBe("9:05 AM")
    expect(formatSessionTime(date)).toBe("09:05")
    expect(formatSessionTime(new Date(2026, 0, 1, 21, 30), "12h")).toBe(
      "9:30 PM"
    )
  })

  it("formats release dates and tolerates invalid timestamps", () => {
    expect(formatReleaseDate("2026-12-27T02:38:44Z")).toBe("27 Dec 2026")
    expect(formatReleaseDate("not-a-date")).toBe("")
  })
})
