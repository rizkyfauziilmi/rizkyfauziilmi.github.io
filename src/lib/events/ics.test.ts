import {
  createIcsCalendarSource,
  MAX_ICS_EVENTS,
  MAX_ICS_FILE_BYTES,
  MAX_ICS_LINES,
} from "@/lib/events/ics"
import type { CalendarSourceParseResult } from "@/lib/events/sources"

const NOW = "2026-12-24T10:00:00.000Z"

function calendar(eventLines: string[]) {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    ...eventLines.flatMap((lines) => [
      "BEGIN:VEVENT",
      ...lines.split(/\r?\n/),
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
  ].join("\r\n")
}

function localDateTime(iso: string) {
  const date = new Date(iso)
  const pad = (value: number) => String(value).padStart(2, "0")
  return {
    date: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    time: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  }
}

function parseEvents(result: CalendarSourceParseResult) {
  if (!result.ok) throw new Error(result.error)
  return result
}

describe("ICS calendar source", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(NOW))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("parses all-day, floating, UTC, and TZID events", () => {
    const source = createIcsCalendarSource("  holidays.ics  ")
    expect(source.source).toBe("ics")
    expect(source.sourceId).toBe("holidays.ics")

    const startUtc = localDateTime("2026-12-24T09:00:00Z")
    const endUtc = localDateTime("2026-12-24T10:30:00Z")
    const startJakarta = localDateTime("2026-12-24T02:00:00Z")
    const endJakarta = localDateTime("2026-12-24T03:00:00Z")

    const result = parseEvents(
      source.parse(
        calendar([
          [
            "UID:all-day",
            "SUMMARY:Conference\\, Day\r\n  1",
            "DESCRIPTION:Line 1\\nLine 2\\; end",
            'ATTENDEE;CN="A:B":mailto:a@example.com',
            "DTSTART;VALUE=DATE:20261224",
            "DTEND;VALUE=DATE:20261227",
          ].join("\r\n"),
          [
            "UID:floating",
            "SUMMARY:Standup",
            "DTSTART:20261224T0900",
            "DTEND:20261224T1030",
          ].join("\r\n"),
          [
            "UID:utc",
            "SUMMARY:UTC call",
            "DTSTART:20261224T090000Z",
            "DTEND:20261224T103000Z",
          ].join("\r\n"),
          [
            "UID:jakarta",
            "SUMMARY:Jakarta sync",
            'DTSTART;TZID="Asia/Jakarta":20261224T090000',
            "DTEND;TZID=Asia/Jakarta:20261224T100000",
          ].join("\r\n"),
        ])
      )
    )

    expect(result.rejected).toEqual([])
    expect(result.events).toEqual([
      {
        title: "Conference, Day 1",
        date: "2026-12-24",
        endDate: "2026-12-26",
        startTime: null,
        endTime: null,
        note: "Line 1\nLine 2; end",
        source: "ics",
        uid: "all-day",
        sourceId: "holidays.ics",
        timezone: null,
        updatedAt: NOW,
      },
      {
        title: "Standup",
        date: "2026-12-24",
        endDate: "2026-12-24",
        startTime: "09:00",
        endTime: "10:30",
        note: "",
        source: "ics",
        uid: "floating",
        sourceId: "holidays.ics",
        timezone: null,
        updatedAt: NOW,
      },
      {
        title: "UTC call",
        date: startUtc.date,
        endDate: endUtc.date,
        startTime: startUtc.time,
        endTime: endUtc.time,
        note: "",
        source: "ics",
        uid: "utc",
        sourceId: "holidays.ics",
        timezone: "UTC",
        updatedAt: NOW,
      },
      {
        title: "Jakarta sync",
        date: startJakarta.date,
        endDate: endJakarta.date,
        startTime: startJakarta.time,
        endTime: endJakarta.time,
        note: "",
        source: "ics",
        uid: "jakarta",
        sourceId: "holidays.ics",
        timezone: "Asia/Jakarta",
        updatedAt: NOW,
      },
    ])
  })

  it("derives end dates from durations and leaves missing ends open", () => {
    const zonedStart = localDateTime("2026-12-24T23:00:00Z")
    const zonedEnd = localDateTime("2026-12-25T00:30:00Z")
    const result = parseEvents(
      createIcsCalendarSource().parse(
        calendar([
          "UID:days\nSUMMARY:Days\nDTSTART;VALUE=DATE:20261224\nDURATION:P2D",
          "UID:week\nSUMMARY:Week\nDTSTART;VALUE=DATE:20261224\nDURATION:P1W",
          "UID:single\nSUMMARY:Single\nDTSTART;VALUE=DATE:20261224",
          "UID:floating-duration\nSUMMARY:Late\nDTSTART:20261224T230000\nDURATION:PT2H",
          "UID:zoned-duration\nSUMMARY:Zoned late\nDTSTART;TZID=UTC:20261224T230000\nDURATION:PT1H30M",
          "UID:combined-duration\nSUMMARY:Combined\nDTSTART:20261224T090000\nDURATION:P1DT2H3M45S",
          "UID:minutes\nSUMMARY:Minutes\nDTSTART:20261224T090000\nDURATION:PT30M",
          "UID:seconds\nSUMMARY:Seconds\nDTSTART:20261224T090000\nDURATION:PT45S",
          "UID:open\nSUMMARY:Open\nDTSTART:20261224T090000",
        ])
      )
    )

    expect(result.rejected).toEqual([])
    expect(
      Object.fromEntries(
        result.events.map((event) => [
          event.uid,
          {
            date: event.date,
            endDate: event.endDate,
            startTime: event.startTime,
            endTime: event.endTime,
            timezone: event.timezone,
          },
        ])
      )
    ).toEqual({
      days: {
        date: "2026-12-24",
        endDate: "2026-12-25",
        startTime: null,
        endTime: null,
        timezone: null,
      },
      week: {
        date: "2026-12-24",
        endDate: "2026-12-30",
        startTime: null,
        endTime: null,
        timezone: null,
      },
      single: {
        date: "2026-12-24",
        endDate: "2026-12-24",
        startTime: null,
        endTime: null,
        timezone: null,
      },
      "floating-duration": {
        date: "2026-12-24",
        endDate: "2026-12-25",
        startTime: "23:00",
        endTime: "01:00",
        timezone: null,
      },
      "zoned-duration": {
        date: zonedStart.date,
        endDate: zonedEnd.date,
        startTime: zonedStart.time,
        endTime: zonedEnd.time,
        timezone: "UTC",
      },
      "combined-duration": {
        date: "2026-12-24",
        endDate: "2026-12-25",
        startTime: "09:00",
        endTime: "11:04",
        timezone: null,
      },
      minutes: {
        date: "2026-12-24",
        endDate: "2026-12-24",
        startTime: "09:00",
        endTime: "09:30",
        timezone: null,
      },
      seconds: {
        date: "2026-12-24",
        endDate: "2026-12-24",
        startTime: "09:00",
        endTime: "09:01",
        timezone: null,
      },
      open: {
        date: "2026-12-24",
        endDate: "2026-12-24",
        startTime: "09:00",
        endTime: null,
        timezone: null,
      },
    })
  })

  it("rejects recurring and invalid events with reasons", () => {
    const longUid = "u".repeat(257)
    const result = parseEvents(
      createIcsCalendarSource("feed").parse(
        calendar([
          "UID:rrule\nSUMMARY:Daily\nDTSTART:20261224T090000\nRRULE:FREQ=DAILY",
          "UID:rdate\nSUMMARY:Extra days\nDTSTART;VALUE=DATE:20261224\nRDATE;VALUE=DATE:20261225",
          "UID:exdate\nSUMMARY:Except days\nDTSTART;VALUE=DATE:20261224\nEXDATE;VALUE=DATE:20261225",
          "SUMMARY:No UID\nDTSTART:20261224T090000",
          `UID:${longUid}\nSUMMARY:Long UID\nDTSTART:20261224T090000`,
          "UID:no-start\nSUMMARY:No start",
          "UID:bad-date-type\nSUMMARY:Bad date\nDTSTART;VALUE=DATE:nope",
          "UID:bad-date-only\nSUMMARY:Bad date only\nDTSTART;VALUE=DATE:20260230",
          "UID:bad-date\nSUMMARY:Bad day\nDTSTART:20260230T090000",
          "UID:bad-format\nSUMMARY:Bad format\nDTSTART:2026-12-24",
          "UID:bad-tz\nSUMMARY:Bad zone\nDTSTART;TZID=Mars/Olympus:20261224T090000",
          "UID:no-summary\nDTSTART:20261224T090000",
          "UID:all-day-timed-end\nSUMMARY:Timed end\nDTSTART;VALUE=DATE:20261224\nDTEND:20261225T000000",
          "UID:all-day-bad-end\nSUMMARY:Bad end\nDTSTART;VALUE=DATE:20261224\nDTEND;VALUE=DATE:20260230",
          "UID:all-day-short-end\nSUMMARY:Short end\nDTSTART;VALUE=DATE:20261224\nDTEND;VALUE=DATE:20261224",
          "UID:all-day-bad-duration\nSUMMARY:Bad duration\nDTSTART;VALUE=DATE:20261224\nDURATION:PT1H",
          "UID:empty-duration\nSUMMARY:Empty duration\nDTSTART:20261224T090000\nDURATION:P",
          "UID:timed-date-end\nSUMMARY:Date end\nDTSTART:20261224T090000\nDTEND;VALUE=DATE:20261225",
          "UID:timed-bad-end\nSUMMARY:Bad end\nDTSTART:20261224T090000\nDTEND:20260230T100000",
          "UID:timed-bad-duration\nSUMMARY:Bad timed duration\nDTSTART:20261224T090000\nDURATION:banana",
          "UID:bad-range\nSUMMARY:Reversed\nDTSTART:20261224T100000\nDTEND:20261224T090000",
        ])
      )
    )

    expect(result.events).toEqual([])
    expect(
      result.rejected.map(({ uid, title, reason }) => ({
        uid,
        title,
        reason,
      }))
    ).toEqual([
      {
        uid: "rrule",
        title: "Daily",
        reason: "Recurring events are not supported.",
      },
      {
        uid: "rdate",
        title: "Extra days",
        reason: "Recurring events are not supported.",
      },
      {
        uid: "exdate",
        title: "Except days",
        reason: "Recurring events are not supported.",
      },
      {
        uid: null,
        title: "No UID",
        reason: "Event UID is missing.",
      },
      {
        uid: longUid,
        title: "Long UID",
        reason: "Event UID is too long.",
      },
      {
        uid: "no-start",
        title: "No start",
        reason: "Event start date is missing.",
      },
      {
        uid: "bad-date-type",
        title: "Bad date",
        reason: "Invalid event date.",
      },
      {
        uid: "bad-date-only",
        title: "Bad date only",
        reason: "Invalid event date.",
      },
      {
        uid: "bad-date",
        title: "Bad day",
        reason: "Invalid event date.",
      },
      {
        uid: "bad-format",
        title: "Bad format",
        reason: "Invalid event date.",
      },
      {
        uid: "bad-tz",
        title: "Bad zone",
        reason: 'Unsupported timezone "Mars/Olympus".',
      },
      {
        uid: "no-summary",
        title: null,
        reason: "Title is required.",
      },
      {
        uid: "all-day-timed-end",
        title: "Timed end",
        reason: "Event end date must be a date.",
      },
      {
        uid: "all-day-bad-end",
        title: "Bad end",
        reason: "Invalid event date.",
      },
      {
        uid: "all-day-short-end",
        title: "Short end",
        reason: "Event end date must be after start date.",
      },
      {
        uid: "all-day-bad-duration",
        title: "Bad duration",
        reason: "Invalid event duration.",
      },
      {
        uid: "empty-duration",
        title: "Empty duration",
        reason: "Invalid event duration.",
      },
      {
        uid: "timed-date-end",
        title: "Date end",
        reason: "Event end time must be a date and time.",
      },
      {
        uid: "timed-bad-end",
        title: "Bad end",
        reason: "Invalid event date.",
      },
      {
        uid: "timed-bad-duration",
        title: "Bad timed duration",
        reason: "Invalid event duration.",
      },
      {
        uid: "bad-range",
        title: "Reversed",
        reason: "End time must be after start time.",
      },
    ])
  })

  it("rejects events longer than 366 days", () => {
    const result = parseEvents(
      createIcsCalendarSource("feed").parse(
        calendar([
          "UID:too-long\nSUMMARY:Too long\nDTSTART;VALUE=DATE:01000101\nDTEND;VALUE=DATE:99991231",
        ])
      )
    )

    expect(result.events).toEqual([])
    expect(result.rejected).toEqual([
      {
        uid: "too-long",
        title: "Too long",
        reason: "Events can span at most 366 days.",
      },
    ])
  })

  it("rejects oversized, overlong, and too-many-event input", () => {
    const source = createIcsCalendarSource()
    expect(source.parse("x".repeat(MAX_ICS_FILE_BYTES + 1))).toEqual({
      ok: false,
      error: "This calendar file is too large.",
    })
    expect(source.parse("\n".repeat(MAX_ICS_LINES + 1))).toEqual({
      ok: false,
      error: "This calendar file has too many lines.",
    })
    const events = Array.from({ length: MAX_ICS_EVENTS + 1 }, (_, index) =>
      [
        "BEGIN:VEVENT",
        `UID:event-${index}`,
        "DTSTART:20261224T090000",
        "END:VEVENT",
      ].join("\r\n")
    )
    expect(
      source.parse(["BEGIN:VCALENDAR", ...events, "END:VCALENDAR"].join("\r\n"))
    ).toEqual({
      ok: false,
      error: "This calendar file has too many events.",
    })
  })

  it("ignores malformed lines and nested VALARM properties", () => {
    const result = parseEvents(
      createIcsCalendarSource().parse(
        [
          "BEGIN:VCALENDAR",
          "VERSION:2.0",
          ":orphan",
          "   :blank-name",
          "NO-COLON-LINE",
          "BEGIN:VEVENT",
          "UID:alarm",
          "SUMMARY:Real event",
          "DTSTART;BROKEN:20261224",
          "BEGIN:VALARM",
          "ACTION:DISPLAY",
          "SUMMARY:Alarm title",
          "END:VALARM",
          "END:VEVENT",
          "END:VCALENDAR",
        ].join("\r\n")
      )
    )

    expect(result.rejected).toEqual([])
    expect(result.events).toMatchObject([
      { uid: "alarm", title: "Real event", date: "2026-12-24" },
    ])
  })

  it("rejects files without a calendar or events", () => {
    expect(createIcsCalendarSource().parse("not a calendar")).toEqual({
      ok: false,
      error: "Not a valid ICS calendar file.",
    })
    expect(
      createIcsCalendarSource().parse(
        "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nEND:VCALENDAR"
      )
    ).toEqual({ ok: false, error: "No events found in this calendar file." })
  })
})
