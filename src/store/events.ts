import { create } from "zustand"
import { persist } from "zustand/middleware"

import {
  createCalendarEventId,
  normalizeEventsState,
  parseCalendarEventDraft,
  sortCalendarEvents,
  type CalendarEvent,
  type CalendarEventSaveResult,
} from "@/lib/events/events"
import { createPersistStorage } from "@/store/storage"

type EventsStore = {
  events: CalendarEvent[]
  addEvent: (draft: unknown) => CalendarEventSaveResult
  updateEvent: (id: string, draft: unknown) => CalendarEventSaveResult
  deleteEvent: (id: string) => void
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
        const event: CalendarEvent = {
          ...parsed.draft,
          id: createCalendarEventId(),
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
        const event: CalendarEvent = { ...parsed.draft, id }
        set((state) => ({
          events: sortCalendarEvents(
            state.events.map((entry) => (entry.id === id ? event : entry))
          ),
        }))
        return { ok: true, event }
      },

      deleteEvent: (id) =>
        set((state) =>
          state.events.some((event) => event.id === id)
            ? { events: state.events.filter((event) => event.id !== id) }
            : state
        ),
    }),
    {
      name: "events",
      storage: createPersistStorage<PersistedEvents>(),
      version: 1,
      partialize: ({ events }): PersistedEvents => ({ events }),
      migrate: (persistedState) => normalizeEventsState(persistedState),
      merge: (persistedState, currentState): EventsStore => ({
        ...currentState,
        ...normalizeEventsState(persistedState),
      }),
    }
  )
)
