import { format } from "date-fns"
import { z } from "zod"

/** A local-date calendar event with optional canonical 24-hour times. */
export type CalendarEvent = {
  id: string
  title: string
  /** Local date key in `yyyy-MM-dd` form. */
  date: string
  /** Start time in `HH:mm`, or null for an all-day event. */
  startTime: string | null
  /** End time in `HH:mm`, or null when no end is set. */
  endTime: string | null
  note: string
}

/** Event fields accepted from UI forms before an id is assigned. */
export type CalendarEventDraft = Omit<CalendarEvent, "id">

/** Result returned by store and form validation for event mutations. */
export type CalendarEventSaveResult =
  { ok: true; event: CalendarEvent } | { ok: false; error: string }

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/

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

function addEventTimeIssues(
  value: { startTime: string | null; endTime: string | null },
  ctx: z.RefinementCtx
) {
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
    value.endTime.localeCompare(value.startTime) < 0
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["endTime"],
      message: "End time must be after start time.",
    })
  }
}

const eventDateTimeShape = {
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

const eventDraftSchema = z
  .object(eventDateTimeShape)
  .superRefine(addEventTimeIssues)

const calendarEventSchema = z
  .object({
    id: z.string().min(1),
    ...eventDateTimeShape,
  })
  .superRefine(addEventTimeIssues)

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
  const result = eventDraftSchema.safeParse(input)
  if (!result.success) {
    return {
      ok: false,
      error: result.error.issues[0]?.message ?? "Invalid event.",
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

/** Groups sorted events by their local date key. */
export function groupEventsByDate(events: CalendarEvent[]) {
  const grouped = new Map<string, CalendarEvent[]>()
  for (const event of sortCalendarEvents(events)) {
    const list = grouped.get(event.date)
    if (list) list.push(event)
    else grouped.set(event.date, [event])
  }
  return grouped
}

/** Normalizes persisted event state, dropping invalid and duplicate events. */
export function normalizeEventsState(input: unknown): {
  events: CalendarEvent[]
} {
  const raw =
    typeof input === "object" && input !== null
      ? (input as { events?: unknown }).events
      : undefined
  if (!Array.isArray(raw)) return { events: [] }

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
