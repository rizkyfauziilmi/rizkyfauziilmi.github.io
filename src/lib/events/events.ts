import { format } from "date-fns"
import { z } from "zod"

/** Sources a calendar event can come from. External sources are imported only. */
export const CALENDAR_EVENT_SOURCES = ["local", "ics"] as const
export type CalendarEventSource = (typeof CALENDAR_EVENT_SOURCES)[number]
export type ExternalCalendarEventSource = Exclude<CalendarEventSource, "local">

/** A local-date calendar event with optional canonical 24-hour times. */
export type CalendarEvent = {
  id: string
  title: string
  /** Local start date key in `yyyy-MM-dd` form. */
  date: string
  /** Local inclusive end date key in `yyyy-MM-dd` form. */
  endDate: string
  /** Start time in `HH:mm`, or null for an all-day event. */
  startTime: string | null
  /** End time in `HH:mm`, or null when no end is set. */
  endTime: string | null
  note: string
  source: CalendarEventSource
  /** Stable UID used for ICS import/export and duplicate detection. */
  uid: string
  /** Identifier of the imported source, or null for local events. */
  sourceId: string | null
  /** Source IANA timezone for imported events, or null when local/floating. */
  timezone: string | null
  /** Last modification or import time as an ISO timestamp. */
  updatedAt: string
}

/** Event fields accepted from UI forms before metadata is assigned. */
export type CalendarEventDraft = Pick<
  CalendarEvent,
  "title" | "date" | "endDate" | "startTime" | "endTime" | "note"
>

/** Event payload returned by a source adapter before the store assigns its id. */
export type ImportedCalendarEvent = CalendarEventDraft & {
  source: ExternalCalendarEventSource
  uid: string
  sourceId: string | null
  timezone: string | null
  updatedAt: string
}

/** Result returned by store and form validation for event mutations. */
export type CalendarEventSaveResult =
  { ok: true; event: CalendarEvent } | { ok: false; error: string }

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/
const TIMESTAMP_PATTERN =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/
const MAX_EVENT_SPAN_DAYS = 366

/** Converts a local `yyyy-MM-dd` key into a local Date at midnight. */
export function dateFromDateKey(value: string) {
  const [year, month, day] = value.split("-").map(Number)
  return new Date(year, month - 1, day)
}

function eventSpanDays(date: string, endDate: string) {
  const [startYear, startMonth, startDay] = date.split("-").map(Number)
  const [endYear, endMonth, endDay] = endDate.split("-").map(Number)
  return (
    (Date.UTC(endYear, endMonth - 1, endDay) -
      Date.UTC(startYear, startMonth - 1, startDay)) /
    86_400_000
  )
}

function isValidDateKey(value: string) {
  if (!DATE_KEY_PATTERN.test(value)) return false
  const [year, month, day] = value.split("-").map(Number)
  const date = new Date(year, month - 1, day)
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  )
}

function isValidTimestamp(value: string) {
  return TIMESTAMP_PATTERN.test(value) && !Number.isNaN(Date.parse(value))
}

function isValidTimeZone(value: string) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value })
    return true
  } catch {
    return false
  }
}

function addEventScheduleIssues(
  value: {
    date: string
    endDate: string
    startTime: string | null
    endTime: string | null
  },
  ctx: z.RefinementCtx
) {
  if (value.endDate.localeCompare(value.date) < 0) {
    ctx.addIssue({
      code: "custom",
      path: ["endDate"],
      message: "End date must be on or after start date.",
    })
  } else if (eventSpanDays(value.date, value.endDate) >= MAX_EVENT_SPAN_DAYS) {
    ctx.addIssue({
      code: "custom",
      path: ["endDate"],
      message: "Events can span at most 366 days.",
    })
  }
  if (value.endTime && !value.startTime) {
    ctx.addIssue({
      code: "custom",
      path: ["endTime"],
      message: "Add a start time before an end time.",
    })
  }
  if (
    value.startTime &&
    value.endTime &&
    value.endDate === value.date &&
    value.endTime.localeCompare(value.startTime) < 0
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["endTime"],
      message: "End time must be after start time.",
    })
  }
}

const eventCoreShape = {
  title: z
    .string()
    .trim()
    .min(1, "Title is required.")
    .max(120, "Title is too long."),
  date: z.string().refine(isValidDateKey, "Choose a valid event date."),
  startTime: z
    .string()
    .regex(TIME_PATTERN, "Use a valid 24-hour time.")
    .nullable(),
  endTime: z
    .string()
    .regex(TIME_PATTERN, "Use a valid 24-hour time.")
    .nullable(),
  note: z.string().trim().max(500, "Note is too long."),
}

const eventScheduleShape = {
  ...eventCoreShape,
  endDate: z.string().refine(isValidDateKey, "Choose a valid end date."),
}

const eventV2MetadataShape = {
  source: z.enum(CALENDAR_EVENT_SOURCES),
  uid: z
    .string()
    .trim()
    .min(1, "Event UID is required.")
    .max(256, "Event UID is too long."),
  sourceId: z
    .string()
    .trim()
    .min(1, "Source id cannot be empty.")
    .max(256, "Source id is too long.")
    .nullable(),
  updatedAt: z.string().refine(isValidTimestamp, "Use a valid timestamp."),
}

const eventMetadataShape = {
  ...eventV2MetadataShape,
  timezone: z
    .string()
    .trim()
    .min(1, "Timezone cannot be empty.")
    .max(100, "Timezone is too long.")
    .refine(isValidTimeZone, "Use a valid timezone.")
    .nullable(),
}

/** Zod schema shared by the local event form and store boundary validation. */
export const calendarEventDraftSchema = z
  .object(eventScheduleShape)
  .superRefine(addEventScheduleIssues)

const legacyV1EventSchema = z
  .object({
    id: z.string().min(1),
    ...eventCoreShape,
  })
  .superRefine((value, ctx) =>
    addEventScheduleIssues({ ...value, endDate: value.date }, ctx)
  )

const version2EventSchema = z
  .object({
    id: z.string().min(1),
    ...eventCoreShape,
    ...eventV2MetadataShape,
  })
  .superRefine((value, ctx) =>
    addEventScheduleIssues({ ...value, endDate: value.date }, ctx)
  )

const calendarEventSchema = z
  .object({
    id: z.string().min(1),
    ...eventScheduleShape,
    ...eventMetadataShape,
  })
  .superRefine(addEventScheduleIssues)

const importedCalendarEventSchema = z
  .object({
    ...eventScheduleShape,
    ...eventV2MetadataShape,
    source: z.literal("ics"),
    timezone: eventMetadataShape.timezone,
  })
  .superRefine(addEventScheduleIssues)

/** Converts a local Date into the event date key used by storage and grouping. */
export function dateKeyFromDate(date: Date) {
  return format(date, "yyyy-MM-dd")
}

/** Generates a unique id for a new calendar event. */
export function createCalendarEventId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`
}

/** Validates and normalizes an event draft, returning the first error message. */
export function parseCalendarEventDraft(
  input: unknown
): { ok: true; draft: CalendarEventDraft } | { ok: false; error: string } {
  const result = calendarEventDraftSchema.safeParse(input)
  if (!result.success) {
    return {
      ok: false,
      error: result.error.issues[0]!.message,
    }
  }
  return { ok: true, draft: result.data }
}

function compareTime(a: string | null, b: string | null) {
  if (a === b) return 0
  if (a === null) return -1
  if (b === null) return 1
  return a.localeCompare(b)
}

/** Validates an imported event payload before the store persists it. */
export function parseImportedCalendarEvent(
  input: unknown
): { ok: true; event: ImportedCalendarEvent } | { ok: false; error: string } {
  const result = importedCalendarEventSchema.safeParse(input)
  if (!result.success) {
    return {
      ok: false,
      error: result.error.issues[0]!.message,
    }
  }
  return { ok: true, event: result.data }
}

/** Sorts events by date, all-day first, then start time and title. */
export function sortCalendarEvents(events: CalendarEvent[]) {
  return [...events].sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      compareTime(a.startTime, b.startTime) ||
      compareTime(a.endTime, b.endTime) ||
      a.title.localeCompare(b.title)
  )
}

/** Groups sorted events on every inclusive day between date and endDate. */
export function groupEventsByDate(events: CalendarEvent[]) {
  const grouped = new Map<string, CalendarEvent[]>()
  for (const event of sortCalendarEvents(events)) {
    const cursor = dateFromDateKey(event.date)
    const end = dateFromDateKey(event.endDate)
    while (cursor.getTime() <= end.getTime()) {
      const key = dateKeyFromDate(cursor)
      const list = grouped.get(key)
      if (list) list.push(event)
      else grouped.set(key, [event])
      cursor.setDate(cursor.getDate() + 1)
    }
  }
  return grouped
}

function getRawEvents(input: unknown) {
  const raw =
    typeof input === "object" && input !== null
      ? (input as { events?: unknown }).events
      : undefined
  return Array.isArray(raw) ? raw : null
}

/** Normalizes persisted event state, dropping invalid and duplicate events. */
export function normalizeEventsState(input: unknown): {
  events: CalendarEvent[]
} {
  const raw = getRawEvents(input)
  if (!raw) return { events: [] }

  const seen = new Set<string>()
  const events: CalendarEvent[] = []
  for (const value of raw) {
    const parsed = calendarEventSchema.safeParse(value)
    if (!parsed.success || seen.has(parsed.data.id)) continue
    seen.add(parsed.data.id)
    events.push(parsed.data)
  }
  return { events: sortCalendarEvents(events) }
}

/** Upgrades version 1 and 2 events to the version 3 schedule model. */
export function migrateEventsState(input: unknown): {
  events: CalendarEvent[]
} {
  const raw = getRawEvents(input)
  if (!raw) return { events: [] }

  const migratedAt = new Date().toISOString()
  const seen = new Set<string>()
  const events: CalendarEvent[] = []
  for (const value of raw) {
    const current = calendarEventSchema.safeParse(value)
    if (current.success) {
      if (seen.has(current.data.id)) continue
      seen.add(current.data.id)
      events.push(current.data)
      continue
    }
    const version2 = version2EventSchema.safeParse(value)
    if (version2.success) {
      if (seen.has(version2.data.id)) continue
      seen.add(version2.data.id)
      events.push({
        ...version2.data,
        endDate: version2.data.date,
        timezone: null,
      })
      continue
    }
    const legacy = legacyV1EventSchema.safeParse(value)
    if (!legacy.success || seen.has(legacy.data.id)) continue
    seen.add(legacy.data.id)
    events.push({
      ...legacy.data,
      endDate: legacy.data.date,
      timezone: null,
      source: "local",
      uid: legacy.data.id,
      sourceId: null,
      updatedAt: migratedAt,
    })
  }
  return { events: sortCalendarEvents(events) }
}
