import type {
  ExternalCalendarEventSource,
  ImportedCalendarEvent,
} from "@/lib/events/events"

export type { ImportedCalendarEvent } from "@/lib/events/events"

export type CalendarSourceRejection = {
  uid: string | null
  title: string | null
  reason: string
}

export type CalendarSourceParseResult =
  | {
      ok: true
      events: ImportedCalendarEvent[]
      rejected: CalendarSourceRejection[]
    }
  | { ok: false; error: string }

/**
 * Adapter for untrusted external calendar input. Implementations parse and
 * validate data only; persisting events is left to the events store. Recurrence
 * is unsupported in the initial ICS stage: adapters must report recurring
 * entries in `rejected` instead of importing occurrences.
 */
export interface CalendarSource {
  readonly source: ExternalCalendarEventSource
  readonly sourceId: string | null
  parse(input: string): CalendarSourceParseResult
}
