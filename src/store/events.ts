import { create } from "zustand"
import { persist } from "zustand/middleware"

import {
  createCalendarEventId,
  migrateEventsState,
  normalizeEventsState,
  parseCalendarEventDraft,
  parseImportedCalendarEvent,
  sortCalendarEvents,
  type CalendarEvent,
  type CalendarEventSaveResult,
  type ImportedCalendarEvent,
} from "@/lib/events/events"
import { MAX_ICS_EVENTS } from "@/lib/events/ics"
import { createPersistStorage } from "@/store/storage"

/** Result returned by the store after importing external events. */
export type CalendarImportResult =
  { ok: true; imported: number; updated: number } | { ok: false; error: string }

type EventsStore = {
  events: CalendarEvent[]
  addEvent: (draft: unknown) => CalendarEventSaveResult
  updateEvent: (id: string, draft: unknown) => CalendarEventSaveResult
  importEvents: (events: unknown) => CalendarImportResult
  deleteEvent: (id: string) => void
  removeEventsBySource: (sourceId: string) => void
  clearEvents: () => void
}

type PersistedEvents = { events: CalendarEvent[] }

/**
 * Persists local calendar events across windows and sessions. Events survive
 * lock/logout/shutdown and clear with site reset.
 */
export const useEventsStore = create<EventsStore>()(
  persist(
    (set) => ({
      events: [],

      addEvent: (draft) => {
        const parsed = parseCalendarEventDraft(draft)
        if (!parsed.ok) return parsed
        const id = createCalendarEventId()
        const event: CalendarEvent = {
          ...parsed.draft,
          id,
          source: "local",
          uid: id,
          sourceId: null,
          timezone: null,
          updatedAt: new Date().toISOString(),
        }
        set((state) => ({
          events: sortCalendarEvents([...state.events, event]),
        }))
        return { ok: true, event }
      },

      updateEvent: (id, draft) => {
        const parsed = parseCalendarEventDraft(draft)
        if (!parsed.ok) return parsed
        const existing = useEventsStore
          .getState()
          .events.find((event) => event.id === id)
        if (!existing) return { ok: false, error: "Event not found." }
        const event: CalendarEvent = {
          ...parsed.draft,
          id,
          source: existing.source,
          uid: existing.uid,
          sourceId: existing.sourceId,
          timezone: existing.timezone,
          updatedAt: new Date().toISOString(),
        }
        set((state) => ({
          events: sortCalendarEvents(
            state.events.map((entry) => (entry.id === id ? event : entry))
          ),
        }))
        return { ok: true, event }
      },

      importEvents: (incoming) => {
        if (!Array.isArray(incoming)) {
          return { ok: false, error: "Invalid imported events." }
        }
        if (incoming.length > MAX_ICS_EVENTS) {
          return { ok: false, error: "Too many events to import." }
        }
        const parsedEvents: ImportedCalendarEvent[] = []
        for (const value of incoming) {
          const parsed = parseImportedCalendarEvent(value)
          if (!parsed.ok) return parsed
          parsedEvents.push(parsed.event)
        }

        let imported = 0
        let updated = 0
        const next = [...useEventsStore.getState().events]
        const indices = new Map<string, number>()
        next.forEach((event, index) => {
          if (event.source === "ics") {
            indices.set(JSON.stringify([event.sourceId, event.uid]), index)
          }
        })
        for (const incomingEvent of parsedEvents) {
          const key = JSON.stringify([
            incomingEvent.sourceId,
            incomingEvent.uid,
          ])
          const index = indices.get(key)
          if (index !== undefined) {
            next[index] = { ...incomingEvent, id: next[index].id }
            updated += 1
          } else {
            indices.set(key, next.length)
            next.push({ ...incomingEvent, id: createCalendarEventId() })
            imported += 1
          }
        }
        if (imported > 0 || updated > 0) {
          set({ events: sortCalendarEvents(next) })
        }
        return { ok: true, imported, updated }
      },

      deleteEvent: (id) =>
        set((state) =>
          state.events.some((event) => event.id === id)
            ? { events: state.events.filter((event) => event.id !== id) }
            : state
        ),

      removeEventsBySource: (sourceId) => {
        const normalized = sourceId.trim()
        if (!normalized) return
        set((state) => ({
          events: state.events.filter(
            (event) => event.source !== "ics" || event.sourceId !== normalized
          ),
        }))
      },

      clearEvents: () =>
        set((state) => (state.events.length > 0 ? { events: [] } : state)),
    }),
    {
      name: "events",
      storage: createPersistStorage<PersistedEvents>(),
      version: 3,
      partialize: ({ events }): PersistedEvents => ({ events }),
      migrate: (persistedState) => migrateEventsState(persistedState),
      merge: (persistedState, currentState): EventsStore => ({
        ...currentState,
        ...normalizeEventsState(persistedState),
      }),
    }
  )
)
