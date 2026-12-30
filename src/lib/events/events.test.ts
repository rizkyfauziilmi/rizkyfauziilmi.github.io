import {
  createCalendarEventId,
  dateFromDateKey,
  dateKeyFromDate,
  groupEventsByDate,
  migrateEventsState,
  normalizeEventsState,
  parseCalendarEventDraft,
  parseImportedCalendarEvent,
  type CalendarEvent,
} from "@/lib/events/events"

const validDraft = {
  title: "  Standup  ",
  date: "2026-12-24",
  endDate: "2026-12-24",
  startTime: "09:00",
  endTime: "09:30",
  note: "  Daily sync  ",
}

function makeEvent(overrides: Partial<CalendarEvent> = {}): CalendarEvent {
  return {
    id: "event",
    title: "Event",
    date: "2026-12-24",
    endDate: "2026-12-24",
    startTime: null,
    endTime: null,
    note: "",
    source: "local",
    uid: "uid",
    sourceId: null,
    timezone: null,
    updatedAt: "2026-12-24T08:00:00.000Z",
    ...overrides,
  }
}

describe("events lib", () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it("falls back to a timestamp id when randomUUID is unavailable", () => {
    const spy = vi
      .spyOn(globalThis.crypto, "randomUUID")
      .mockReturnValue(undefined as never)
    expect(createCalendarEventId()).toMatch(/^\d+-/)
    spy.mockRestore()
  })

  it("formats local date keys without UTC shifting", () => {
    expect(dateKeyFromDate(new Date(2026, 11, 24, 23, 59))).toBe("2026-12-24")
    expect(dateFromDateKey("2026-12-24").getTime()).toBe(
      new Date(2026, 11, 24).getTime()
    )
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
      parseCalendarEventDraft({ ...validDraft, endDate: "2026-02-30" })
    ).toEqual({ ok: false, error: "Choose a valid end date." })
    expect(
      parseCalendarEventDraft({ ...validDraft, endDate: "2026-12-23" })
    ).toEqual({ ok: false, error: "End date must be on or after start date." })
    expect(
      parseCalendarEventDraft({
        ...validDraft,
        date: "2026-01-01",
        endDate: "2027-01-02",
        startTime: null,
        endTime: null,
      })
    ).toEqual({ ok: false, error: "Events can span at most 366 days." })
    expect(
      parseCalendarEventDraft({ ...validDraft, startTime: "9:00" })
    ).toEqual({ ok: false, error: "Use a valid 24-hour time." })
    expect(
      parseCalendarEventDraft({
        ...validDraft,
        source: "ics",
      })
    ).toEqual({
      ok: true,
      draft: { ...validDraft, title: "Standup", note: "Daily sync" },
    })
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

  it("allows all-day, open-ended, and multi-day events", () => {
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
    expect(
      parseCalendarEventDraft({
        ...validDraft,
        endDate: "2026-12-26",
        startTime: null,
        endTime: null,
      })
    ).toMatchObject({ ok: true })
    expect(
      parseCalendarEventDraft({
        ...validDraft,
        endDate: "2026-12-25",
        startTime: "22:00",
        endTime: "02:00",
      })
    ).toMatchObject({ ok: true })
    expect(
      parseCalendarEventDraft({
        ...validDraft,
        date: "2026-01-01",
        endDate: "2027-01-01",
        startTime: null,
        endTime: null,
      })
    ).toMatchObject({ ok: true })
  })

  it("validates imported event payloads at the store boundary", () => {
    const imported = {
      title: "  Imported  ",
      date: "2026-12-24",
      endDate: "2026-12-25",
      startTime: null,
      endTime: null,
      note: "  From ICS  ",
      source: "ics" as const,
      uid: "  ics-uid  ",
      sourceId: "team.ics",
      timezone: "Asia/Jakarta",
      updatedAt: "2026-12-24T08:00:00.000Z",
    }
    expect(parseImportedCalendarEvent(imported)).toEqual({
      ok: true,
      event: {
        ...imported,
        title: "Imported",
        note: "From ICS",
        uid: "ics-uid",
      },
    })
    expect(
      parseImportedCalendarEvent({ ...imported, source: "local" })
    ).toMatchObject({ ok: false })
    expect(
      parseImportedCalendarEvent({ ...imported, timezone: "Mars/Olympus" })
    ).toEqual({ ok: false, error: "Use a valid timezone." })
    expect(
      parseImportedCalendarEvent({ ...imported, endDate: "2026-12-23" })
    ).toEqual({
      ok: false,
      error: "End date must be on or after start date.",
    })
  })

  it("sorts and groups events by date with all-day events first", () => {
    const events: CalendarEvent[] = [
      makeEvent({ id: "late", title: "Late", startTime: "10:00" }),
      makeEvent({ id: "all-day", title: "Holiday" }),
      makeEvent({ id: "early", title: "Early", startTime: "09:00" }),
      makeEvent({
        id: "next-day",
        title: "Tomorrow",
        date: "2026-12-25",
        endDate: "2026-12-25",
      }),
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

  it("groups multi-day events on every inclusive day", () => {
    const multiDay = makeEvent({
      id: "trip",
      title: "Trip",
      date: "2026-12-24",
      endDate: "2026-12-26",
    })

    const grouped = groupEventsByDate([multiDay])
    expect([...grouped.keys()]).toEqual([
      "2026-12-24",
      "2026-12-25",
      "2026-12-26",
    ])
    expect(grouped.get("2026-12-25")?.map((event) => event.id)).toEqual([
      "trip",
    ])
  })

  it("drops invalid and duplicate persisted events", () => {
    const valid = makeEvent({ id: "a", uid: "uid-a" })
    const imported = makeEvent({
      id: "imported",
      source: "ics",
      uid: "ics-uid",
      sourceId: "work.ics",
      timezone: "Asia/Jakarta",
    })
    expect(
      normalizeEventsState({
        events: [
          valid,
          valid,
          imported,
          { ...valid, id: "bad-date", date: "not-a-date" },
          { ...valid, id: "bad-end-date", endDate: "2026-12-23" },
          {
            ...valid,
            id: "bad-span",
            date: "0100-01-01",
            endDate: "9999-12-31",
          },
          { ...valid, id: "bad-end-format", endDate: "2026-02-30" },
          { ...valid, id: "bad-source", source: "google" },
          { ...valid, id: "bad-uid", uid: "  " },
          { ...valid, id: "bad-source-id", sourceId: "" },
          { ...valid, id: "bad-timezone", timezone: "Mars/Olympus" },
          { ...valid, id: "bad-updated", updatedAt: "yesterday" },
          { ...valid, id: "bad-range", startTime: "10:00", endTime: "09:00" },
          {
            id: "missing-fields",
            title: "Keep",
            date: "2026-12-24",
            startTime: null,
            endTime: null,
            note: "",
            source: "local",
            uid: "missing",
            sourceId: null,
            updatedAt: "2026-12-24T08:00:00.000Z",
          },
          "garbage",
        ],
      })
    ).toEqual({ events: [valid, imported] })
    expect(normalizeEventsState(null)).toEqual({ events: [] })
    expect(normalizeEventsState({ events: "nope" })).toEqual({ events: [] })
  })

  it("migrates version 1 and 2 events to the version 3 model", () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date("2026-12-24T10:00:00.000Z"))
    const legacy = {
      id: "old",
      title: "Legacy",
      date: "2026-12-24",
      startTime: null,
      endTime: null,
      note: "",
    }
    const version2 = {
      id: "v2",
      title: "Version 2",
      date: "2026-12-25",
      startTime: "09:00",
      endTime: "10:00",
      note: "",
      source: "ics" as const,
      uid: "kept-uid",
      sourceId: "feed",
      updatedAt: "2026-01-01T00:00:00.000Z",
    }
    const current = makeEvent({
      id: "new",
      title: "Current",
      date: "2026-12-26",
      endDate: "2026-12-27",
      timezone: "Asia/Jakarta",
    })
    expect(
      migrateEventsState({
        events: [legacy, legacy, version2, version2, current],
      })
    ).toEqual({
      events: [
        {
          ...legacy,
          endDate: "2026-12-24",
          timezone: null,
          source: "local",
          uid: "old",
          sourceId: null,
          updatedAt: "2026-12-24T10:00:00.000Z",
        },
        {
          ...version2,
          endDate: "2026-12-25",
          timezone: null,
        },
        current,
      ],
    })
    expect(
      migrateEventsState({
        events: [
          { ...legacy, id: "bad", startTime: "10:00", endTime: "09:00" },
        ],
      })
    ).toEqual({ events: [] })
    expect(migrateEventsState(null)).toEqual({ events: [] })
  })
})
