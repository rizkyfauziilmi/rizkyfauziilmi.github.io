import {
  formatReleaseDate,
  formatSelectedDate,
  formatSessionTime,
  formatTime,
  formatTriggerLabel,
  formatWeekdayName,
} from "@/lib/common/date"

describe("date formatters", () => {
  const date = new Date(2026, 11, 24, 9, 5, 7)

  it("formats top-bar clock, trigger, and selection labels", () => {
    expect(formatTime(date)).toBe("09:05:07")
    expect(formatTriggerLabel(date)).toBe("24 Dec, 09:05")
    expect(formatSelectedDate(date)).toBe("Thursday 24 December 2026")
    expect(formatWeekdayName(date)).toBe("Thu")
  })

  it("formats session timestamps in twelve-hour time", () => {
    expect(formatSessionTime(date)).toBe("9:05 AM")
    expect(formatSessionTime(new Date(2026, 0, 1, 21, 30))).toBe("9:30 PM")
  })

  it("formats release dates and tolerates invalid timestamps", () => {
    expect(formatReleaseDate("2026-12-27T02:38:44Z")).toBe("27 Dec 2026")
    expect(formatReleaseDate("not-a-date")).toBe("")
  })
})
