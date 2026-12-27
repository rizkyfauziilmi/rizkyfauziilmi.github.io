import {
  formatClockTime,
  formatDate,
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
    expect(formatTriggerLabel(date)).toBe("24 Dec 2026, 09:05")
    expect(formatSelectedDate(date)).toBe("24 Dec 2026")
    expect(formatWeekdayName(date)).toBe("Thu")
  })

  it("formats 12-hour clocks with correct midnight and noon periods", () => {
    expect(formatClockTime(date, "12h")).toBe("9:05 AM")
    expect(formatTime(date, "12h")).toBe("9:05:07 AM")
    expect(formatTriggerLabel(date, "12h")).toBe("24 Dec 2026, 9:05 AM")
    expect(formatClockTime(new Date(2026, 0, 1, 0, 5), "12h")).toBe("12:05 AM")
    expect(formatClockTime(new Date(2026, 0, 1, 12, 5), "12h")).toBe("12:05 PM")
    expect(formatClockTime(new Date(2026, 0, 1, 21, 30), "24h")).toBe("21:30")
  })

  it("formats dates with custom date-fns patterns and safe fallbacks", () => {
    expect(formatDate(date, "yyyy-MM-dd")).toBe("2026-12-24")
    expect(formatDate(date, "YYYY")).toBe("24 Dec 2026")
    expect(formatTriggerLabel(date, "12h", "dd/MM/yyyy")).toBe(
      "24/12/2026, 9:05 AM"
    )
    expect(formatSelectedDate(date, "EEEE, d MMMM yyyy")).toBe(
      "Thursday, 24 December 2026"
    )
  })

  it("formats optional seconds in triggers and session timestamps", () => {
    expect(formatClockTime(date, "24h", { seconds: true })).toBe("09:05:07")
    expect(formatTriggerLabel(date, "24h", "dd MMM yyyy", true)).toBe(
      "24 Dec 2026, 09:05:07"
    )
    expect(formatTriggerLabel(date, "12h", "dd MMM yyyy", true)).toBe(
      "24 Dec 2026, 9:05:07 AM"
    )
    expect(formatSessionTime(date, "12h")).toBe("9:05 AM")
    expect(formatSessionTime(date)).toBe("09:05")
    expect(formatSessionTime(date, "24h", true)).toBe("09:05:07")
    expect(formatSessionTime(date, "12h", true)).toBe("9:05:07 AM")
    expect(formatSessionTime(new Date(2026, 0, 1, 21, 30), "12h")).toBe(
      "9:30 PM"
    )
  })

  it("formats release dates and tolerates invalid timestamps", () => {
    expect(formatReleaseDate("2026-12-27T02:38:44Z")).toBe("27 Dec 2026")
    expect(formatReleaseDate("2026-12-27T02:38:44Z", "yyyy-MM-dd")).toBe(
      "2026-12-27"
    )
    expect(formatReleaseDate("not-a-date")).toBe("")
  })
})
