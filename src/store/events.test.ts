import { migrateEventsState, normalizeEventsState } from "@/lib/events/events"
import { MAX_ICS_EVENTS } from "@/lib/events/ics"
import { useEventsStore } from "@/store/events"

const draft = {
  title: "Design review",
  date: "2026-12-24",
  endDate: "2026-12-24",
  startTime: "14:00",
  endTime: "15:00",
  note: "Bring mockups",
}

const NOW = "2026-12-24T08:00:00.000Z"
const LATER = "2026-12-24T08:05:00.000Z"

const persistedEvent = {
  ...draft,
  id: "valid",
  source: "local",
  uid: "valid",
  sourceId: null,
  timezone: null,
  updatedAt: NOW,
}

describe("useEventsStore", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(NOW))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("adds, updates, and deletes validated events", () => {
    const added = useEventsStore.getState().addEvent(draft)
    expect(added).toEqual({
      ok: true,
      event: {
        ...draft,
        id: added.ok ? added.event.id : "",
        source: "local",
        uid: added.ok ? added.event.id : "",
        sourceId: null,
        timezone: null,
        updatedAt: NOW,
      },
    })
    const other = useEventsStore.getState().addEvent({
      ...draft,
      title: "Other event",
      date: "2026-12-25",
      endDate: "2026-12-25",
    })
    if (!added.ok || !other.ok) return
    expect(useEventsStore.getState().events).toEqual([added.event, other.event])

    vi.setSystemTime(new Date(LATER))
    const updated = useEventsStore.getState().updateEvent(added.event.id, {
      ...draft,
      title: "Design review v2",
      endDate: "2026-12-26",
      endTime: null,
      source: "ics",
      uid: "overridden",
      sourceId: "overridden",
      timezone: "Asia/Jakarta",
      updatedAt: "2026-01-01T00:00:00.000Z",
    })
    expect(updated).toEqual({
      ok: true,
      event: {
        ...draft,
        id: added.event.id,
        title: "Design review v2",
        endDate: "2026-12-26",
        endTime: null,
        source: "local",
        uid: added.event.uid,
        sourceId: null,
        timezone: null,
        updatedAt: LATER,
      },
    })
    expect(useEventsStore.getState().events[0]).toMatchObject({
      id: added.event.id,
      title: "Design review v2",
      endDate: "2026-12-26",
      endTime: null,
    })
    expect(useEventsStore.getState().events[1]).toEqual(other.event)

    useEventsStore.getState().deleteEvent(added.event.id)
    expect(useEventsStore.getState().events).toEqual([other.event])
    useEventsStore.getState().deleteEvent("missing")
    expect(useEventsStore.getState().events).toEqual([other.event])
  })

  it("rejects invalid drafts and missing events at the store boundary", () => {
    const invalid = useEventsStore.getState().addEvent({
      ...draft,
      title: "",
    })
    expect(invalid).toEqual({ ok: false, error: "Title is required." })
    expect(useEventsStore.getState().events).toEqual([])

    expect(useEventsStore.getState().updateEvent("missing", draft)).toEqual({
      ok: false,
      error: "Event not found.",
    })
    expect(
      useEventsStore.getState().updateEvent("missing", {
        ...draft,
        startTime: "16:00",
        endTime: "15:00",
      })
    ).toEqual({ ok: false, error: "End time must be after start time." })
  })

  it("imports validated ICS events and updates re-imported duplicates", () => {
    const imported = {
      title: "Imported review",
      date: "2026-12-25",
      endDate: "2026-12-26",
      startTime: "09:00",
      endTime: "10:00",
      note: "From feed",
      source: "ics",
      uid: "ics-1",
      sourceId: "team.ics",
      timezone: "Asia/Jakarta",
      updatedAt: NOW,
    }
    const otherSource = {
      ...imported,
      title: "Other file",
      uid: "ics-2",
      sourceId: "other.ics",
    }

    expect(useEventsStore.getState().importEvents("nope")).toEqual({
      ok: false,
      error: "Invalid imported events.",
    })
    expect(
      useEventsStore.getState().importEvents([{ ...imported, title: "" }])
    ).toEqual({ ok: false, error: "Title is required." })
    expect(useEventsStore.getState().importEvents([])).toEqual({
      ok: true,
      imported: 0,
      updated: 0,
    })
    expect(useEventsStore.getState().events).toEqual([])

    expect(
      useEventsStore.getState().importEvents([imported, otherSource])
    ).toEqual({ ok: true, imported: 2, updated: 0 })
    const first = useEventsStore.getState().events[0]
    expect(first).toMatchObject(imported)
    expect(first.id).toBeTruthy()
    expect(useEventsStore.getState().events).toHaveLength(2)

    vi.setSystemTime(new Date(LATER))
    expect(
      useEventsStore.getState().importEvents([
        {
          ...imported,
          title: "Updated review",
          endDate: "2026-12-27",
          updatedAt: LATER,
        },
        { ...imported, title: "Duplicate source", sourceId: "copy.ics" },
      ])
    ).toEqual({ ok: true, imported: 1, updated: 1 })
    expect(useEventsStore.getState().events).toHaveLength(3)
    expect(
      useEventsStore.getState().events.find((event) => event.id === first.id)
    ).toEqual({
      ...imported,
      id: first.id,
      title: "Updated review",
      endDate: "2026-12-27",
      updatedAt: LATER,
    })
  })

  it("upserts duplicate events in one batch and caps import size", () => {
    const imported = {
      title: "Batch event",
      date: "2026-12-25",
      endDate: "2026-12-25",
      startTime: null,
      endTime: null,
      note: "",
      source: "ics" as const,
      uid: "batch-1",
      sourceId: "batch.ics",
      timezone: null,
      updatedAt: NOW,
    }
    expect(
      useEventsStore
        .getState()
        .importEvents([imported, { ...imported, title: "Batch event updated" }])
    ).toEqual({ ok: true, imported: 1, updated: 1 })
    expect(useEventsStore.getState().events).toHaveLength(1)
    expect(useEventsStore.getState().events[0]).toMatchObject({
      title: "Batch event updated",
      uid: "batch-1",
      sourceId: "batch.ics",
    })

    const tooMany = Array.from({ length: MAX_ICS_EVENTS + 1 }, (_, index) => ({
      ...imported,
      uid: `too-many-${index}`,
    }))
    expect(useEventsStore.getState().importEvents(tooMany)).toEqual({
      ok: false,
      error: "Too many events to import.",
    })
    expect(useEventsStore.getState().events).toHaveLength(1)
  })

  it("removes imported events by source and clears all events", () => {
    const imported = {
      title: "Imported review",
      date: "2026-12-25",
      endDate: "2026-12-25",
      startTime: null,
      endTime: null,
      note: "",
      source: "ics",
      uid: "ics-1",
      sourceId: "team.ics",
      timezone: null,
      updatedAt: NOW,
    }
    useEventsStore.getState().addEvent(draft)
    expect(
      useEventsStore
        .getState()
        .importEvents([
          imported,
          { ...imported, uid: "ics-2" },
          { ...imported, uid: "ics-3", sourceId: "other.ics" },
        ])
    ).toEqual({ ok: true, imported: 3, updated: 0 })
    expect(useEventsStore.getState().events).toHaveLength(4)

    useEventsStore.getState().removeEventsBySource(" ")
    expect(useEventsStore.getState().events).toHaveLength(4)

    useEventsStore.getState().removeEventsBySource("team.ics")
    expect(useEventsStore.getState().events).toHaveLength(2)
    expect(
      useEventsStore
        .getState()
        .events.every(
          (event) => event.source !== "ics" || event.sourceId === "other.ics"
        )
    ).toBe(true)

    useEventsStore.getState().clearEvents()
    expect(useEventsStore.getState().events).toEqual([])
    useEventsStore.getState().clearEvents()
    expect(useEventsStore.getState().events).toEqual([])
  })

  it("persists only events and normalizes malformed persisted data", () => {
    const added = useEventsStore.getState().addEvent(draft)
    expect(added.ok).toBe(true)

    const partialize = useEventsStore.persist.getOptions().partialize
    expect(partialize?.(useEventsStore.getState())).toEqual({
      events: added.ok ? [added.event] : [],
    })

    const options = useEventsStore.persist.getOptions()
    const malformed = {
      events: [
        persistedEvent,
        { ...persistedEvent, title: "Duplicate" },
        { ...persistedEvent, id: "invalid", startTime: null, endTime: "10:00" },
        { ...draft, id: "legacy" },
      ],
    }
    expect(options.migrate?.(malformed, 1)).toEqual(
      migrateEventsState(malformed)
    )
    expect(options.merge?.(malformed, useEventsStore.getState())).toMatchObject(
      normalizeEventsState(malformed)
    )
    expect(normalizeEventsState(malformed)).toEqual({
      events: [persistedEvent],
    })
  })
})
