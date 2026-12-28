import { normalizeEventsState } from "@/lib/events/events"
import { useEventsStore } from "@/store/events"

const draft = {
  title: "Design review",
  date: "2026-12-24",
  startTime: "14:00",
  endTime: "15:00",
  note: "Bring mockups",
}

describe("useEventsStore", () => {
  it("adds, updates, and deletes validated events", () => {
    const added = useEventsStore.getState().addEvent(draft)
    expect(added.ok).toBe(true)
    if (!added.ok) return
    expect(useEventsStore.getState().events).toEqual([added.event])

    const updated = useEventsStore.getState().updateEvent(added.event.id, {
      ...draft,
      title: "Design review v2",
      endTime: null,
    })
    expect(updated.ok).toBe(true)
    expect(useEventsStore.getState().events[0]).toMatchObject({
      id: added.event.id,
      title: "Design review v2",
      endTime: null,
    })

    useEventsStore.getState().deleteEvent(added.event.id)
    expect(useEventsStore.getState().events).toEqual([])
    useEventsStore.getState().deleteEvent("missing")
    expect(useEventsStore.getState().events).toEqual([])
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
        { ...draft, id: "valid" },
        { ...draft, id: "duplicate" },
        { ...draft, id: "duplicate" },
        { ...draft, id: "invalid", startTime: null, endTime: "10:00" },
      ],
    }
    expect(options.migrate?.(malformed, 0)).toEqual(
      normalizeEventsState(malformed)
    )
    expect(options.merge?.(malformed, useEventsStore.getState())).toMatchObject(
      normalizeEventsState(malformed)
    )
  })
})
