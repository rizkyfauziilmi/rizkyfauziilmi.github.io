import {
  dateKeyFromDate,
  groupEventsByDate,
  normalizeEventsState,
  parseCalendarEventDraft,
  type CalendarEvent,
} from "@/lib/events/events"

const validDraft = {
  title: "  Standup  ",
  date: "2026-12-24",
  startTime: "09:00",
  endTime: "09:30",
  note: "  Daily sync  ",
}

describe("events lib", () => {
  it("formats local date keys without UTC shifting", () => {
    expect(dateKeyFromDate(new Date(2026, 11, 24, 23, 59))).toBe("2026-12-24")
  })

  it("normalizes valid drafts and rejects invalid fields", () => {
    expect(parseCalendarEventDraft(validDraft)).toEqual({
      ok: true,
      draft: { ...validDraft, title: "Standup", note: "Daily sync" },
    })

    expect(parseCalendarEventDraft({ ...validDraft, title: "  " })).toEqual({
      ok: false,
      error: "Title is required.",
    })
    expect(
      parseCalendarEventDraft({ ...validDraft, date: "2026-02-30" })
    ).toEqual({ ok: false, error: "Choose a valid event date." })
    expect(
      parseCalendarEventDraft({ ...validDraft, startTime: "9:00" })
    ).toEqual({ ok: false, error: "Use a valid 24-hour time." })
    expect(
      parseCalendarEventDraft({
        ...validDraft,
        startTime: null,
        endTime: "10:00",
      })
    ).toEqual({ ok: false, error: "Add a start time before an end time." })
    expect(
      parseCalendarEventDraft({ ...validDraft, endTime: "08:00" })
    ).toEqual({ ok: false, error: "End time must be after start time." })
  })

  it("allows all-day and open-ended events", () => {
    expect(
      parseCalendarEventDraft({
        ...validDraft,
        startTime: null,
        endTime: null,
      })
    ).toMatchObject({ ok: true })
    expect(
      parseCalendarEventDraft({ ...validDraft, endTime: null })
    ).toMatchObject({ ok: true })
  })

  it("sorts and groups events by date with all-day events first", () => {
    const events: CalendarEvent[] = [
      {
        id: "late",
        title: "Late",
        date: "2026-12-24",
        startTime: "10:00",
        endTime: null,
        note: "",
      },
      {
        id: "all-day",
        title: "Holiday",
        date: "2026-12-24",
        startTime: null,
        endTime: null,
        note: "",
      },
      {
        id: "early",
        title: "Early",
        date: "2026-12-24",
        startTime: "09:00",
        endTime: null,
        note: "",
      },
      {
        id: "next-day",
        title: "Tomorrow",
        date: "2026-12-25",
        startTime: null,
        endTime: null,
        note: "",
      },
    ]

    const grouped = groupEventsByDate(events)
    expect(grouped.get("2026-12-24")?.map((event) => event.id)).toEqual([
      "all-day",
      "early",
      "late",
    ])
    expect(grouped.get("2026-12-25")?.map((event) => event.id)).toEqual([
      "next-day",
    ])
  })

  it("drops invalid and duplicate persisted events", () => {
    const valid = {
      id: "a",
      title: "Keep",
      date: "2026-12-24",
      startTime: null,
      endTime: null,
      note: "",
    }
    expect(
      normalizeEventsState({
        events: [
          valid,
          valid,
          { ...valid, id: "bad-date", date: "not-a-date" },
          { ...valid, id: "bad-range", startTime: "10:00", endTime: "09:00" },
          "garbage",
        ],
      })
    ).toEqual({ events: [valid] })
    expect(normalizeEventsState(null)).toEqual({ events: [] })
    expect(normalizeEventsState({ events: "nope" })).toEqual({ events: [] })
  })
})
