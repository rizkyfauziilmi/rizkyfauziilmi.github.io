// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from "@testing-library/react"

import { CalendarMenu } from "@/features/top-bar/components/status/calendar-menu"
import { MAX_ICS_FILE_BYTES } from "@/lib/events/ics"
import { useClockStore } from "@/store/clock"
import { useEventsStore } from "@/store/events"
import { useSettingsStore } from "@/store/settings"

async function setEventRange(start: Date, end: Date) {
  const group = screen.getByRole("group", { name: "Dates" })
  fireEvent.click(within(group).getByRole("button"))
  await act(async () => {
    vi.advanceTimersByTime(100)
  })
  const dialog = screen.getByRole("dialog", { name: "Dates" })
  const clickDay = (date: Date) => {
    const day = dialog.querySelector<HTMLButtonElement>(
      `[data-day="${date.toLocaleDateString()}"]`
    )
    expect(day).not.toBeNull()
    fireEvent.click(day!)
  }
  clickDay(start)
  await act(async () => {
    vi.advanceTimersByTime(100)
  })
  clickDay(end)
  await act(async () => {
    vi.advanceTimersByTime(100)
  })
}

async function setEventTime(
  label: "Start" | "End",
  hour: string,
  minute: string
) {
  const group = screen.getByRole("group", { name: label })
  fireEvent.click(within(group).getByRole("button"))
  await act(async () => {
    vi.advanceTimersByTime(100)
  })
  fireEvent.click(
    within(screen.getByRole("listbox", { name: "Hour" })).getByRole("option", {
      name: hour,
    })
  )
  fireEvent.click(
    within(screen.getByRole("listbox", { name: "Minute" })).getByRole(
      "option",
      { name: minute }
    )
  )
  fireEvent.click(screen.getByRole("button", { name: "OK" }))
  await act(async () => {
    vi.advanceTimersByTime(100)
  })
}

function icsFile(
  content: string,
  name = "team.ics",
  read: () => Promise<string> = () => Promise.resolve(content)
) {
  const file = new File([content], name, { type: "text/calendar" })
  Object.defineProperty(file, "text", { value: read })
  return file
}

async function submitEventForm(name: "Add" | "Save") {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }))
  })
}

const IMPORT_ICS = [
  "BEGIN:VCALENDAR",
  "VERSION:2.0",
  "BEGIN:VEVENT",
  "UID:imported-1",
  "SUMMARY:Imported planning",
  "DTSTART;VALUE=DATE:20261224",
  "DTEND;VALUE=DATE:20261226",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "UID:imported-2",
  "SUMMARY:Imported review",
  "DTSTART:20261224T090000",
  "DTEND:20261224T100000",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "UID:recurring-1",
  "SUMMARY:Daily sync",
  "DTSTART:20261224T090000",
  "RRULE:FREQ=DAILY",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "UID:recurring-2",
  "SUMMARY:Weekly sync",
  "DTSTART:20261224T090000",
  "RRULE:FREQ=WEEKLY",
  "END:VEVENT",
  "END:VCALENDAR",
].join("\r\n")

const VALID_ICS = [
  "BEGIN:VCALENDAR",
  "VERSION:2.0",
  "BEGIN:VEVENT",
  "UID:imported-3",
  "SUMMARY:Imported note",
  "DTSTART;VALUE=DATE:20261224",
  "END:VEVENT",
  "END:VCALENDAR",
].join("\r\n")

describe("CalendarMenu", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 24, 9, 5, 7))
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it("shows the trigger label, opens the calendar, and ticks the clock", async () => {
    const clearInterval = vi.spyOn(window, "clearInterval")
    const { unmount } = render(<CalendarMenu />)
    const trigger = screen.getByRole("button", { name: "Open calendar" })

    expect(trigger).toHaveTextContent("24 Dec 2026, 09:05")

    fireEvent.click(trigger)
    await act(async () => {
      vi.advanceTimersByTime(100)
    })

    expect(screen.getByText("09:05")).toBeInTheDocument()
    expect(screen.getByText("24 Dec 2026")).toBeInTheDocument()
    expect(screen.getByText("No events")).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Events" })).toBeInTheDocument()

    act(() => {
      useClockStore.getState().setShowSeconds(true)
    })
    expect(trigger).toHaveTextContent("24 Dec 2026, 09:05:07")
    expect(screen.getByText("09:05:07")).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(1000)
    })

    expect(screen.getByText("09:05:08")).toBeInTheDocument()

    unmount()
    expect(clearInterval).toHaveBeenCalled()
  })

  it("keeps the open calendar mounted while the clock ticks", async () => {
    render(<CalendarMenu />)

    fireEvent.click(screen.getByRole("button", { name: "Open calendar" }))
    await act(async () => {
      vi.advanceTimersByTime(100)
    })

    const calendar = document.querySelector("[data-slot='calendar']")
    const selectedDay = document.querySelector('[data-selected-single="true"]')
    expect(calendar).not.toBeNull()
    expect(selectedDay).not.toBeNull()

    act(() => {
      vi.advanceTimersByTime(1000)
    })

    expect(document.querySelector("[data-slot='calendar']")).toBe(calendar)
    expect(document.querySelector('[data-selected-single="true"]')).toBe(
      selectedDay
    )
  })

  it("follows format and manual clock changes immediately", async () => {
    render(<CalendarMenu />)
    const trigger = screen.getByRole("button", { name: "Open calendar" })

    expect(trigger).toHaveTextContent("24 Dec 2026, 09:05")

    act(() => {
      useClockStore.getState().setTimeFormat("12h")
    })
    expect(trigger).toHaveTextContent("24 Dec 2026, 9:05 AM")

    act(() => {
      useClockStore.getState().setDateFormat("yyyy-MM-dd")
    })
    expect(trigger).toHaveTextContent("2026-12-24, 9:05 AM")

    act(() => {
      useClockStore.getState().setManualTime(new Date(2026, 11, 25, 14, 30, 0))
    })
    expect(trigger).toHaveTextContent("2026-12-25, 2:30 PM")

    fireEvent.click(trigger)
    await act(async () => {
      vi.advanceTimersByTime(100)
    })

    expect(screen.getByText("2:30 PM")).toBeInTheDocument()
    expect(screen.getByText("2026-12-25")).toBeInTheDocument()

    act(() => {
      useClockStore.getState().setShowSeconds(true)
    })
    expect(trigger).toHaveTextContent("2026-12-25, 2:30:00 PM")
    expect(screen.getByText("2:30:00 PM")).toBeInTheDocument()
  })

  it("clears the selected date when the active day is clicked", async () => {
    render(<CalendarMenu />)

    fireEvent.click(screen.getByRole("button", { name: "Open calendar" }))
    await act(async () => {
      vi.advanceTimersByTime(100)
    })

    const selectedDay = document.querySelector<HTMLElement>(
      '[data-selected-single="true"]'
    )
    expect(selectedDay).not.toBeNull()

    fireEvent.click(selectedDay!)

    expect(screen.getByText("No date selected")).toBeInTheDocument()
  })

  it("adds an event, marks its day, and lists events per selected day", async () => {
    render(<CalendarMenu />)

    fireEvent.click(screen.getByRole("button", { name: "Open calendar" }))
    await act(async () => {
      vi.advanceTimersByTime(100)
    })

    fireEvent.click(screen.getByRole("button", { name: "Add event" }))
    fireEvent.change(screen.getByLabelText("Title"), {
      target: { value: "Design review" },
    })
    await setEventTime("Start", "09", "00")
    await setEventTime("End", "10", "30")
    fireEvent.change(screen.getByLabelText("Note"), {
      target: { value: "Bring mockups" },
    })
    await submitEventForm("Add")

    expect(screen.getByText("Design review")).toBeInTheDocument()
    expect(screen.getByText("09:00 – 10:30")).toBeInTheDocument()
    expect(screen.getByText("Bring mockups")).toBeInTheDocument()
    expect(document.querySelectorAll('[data-has-events="true"]')).toHaveLength(
      1
    )

    const day25Label = new Date(2026, 11, 25).toLocaleDateString()
    const day25 = document.querySelector<HTMLButtonElement>(
      `[data-day="${day25Label}"]`
    )
    expect(day25).not.toBeNull()
    fireEvent.click(day25!)

    expect(screen.getByText("No events")).toBeInTheDocument()
    expect(document.querySelectorAll('[data-has-events="true"]')).toHaveLength(
      1
    )
  })

  it("edits and deletes an event from the day panel", async () => {
    render(<CalendarMenu />)

    fireEvent.click(screen.getByRole("button", { name: "Open calendar" }))
    await act(async () => {
      vi.advanceTimersByTime(100)
    })

    fireEvent.click(screen.getByRole("button", { name: "Add event" }))
    fireEvent.change(screen.getByLabelText("Title"), {
      target: { value: "Standup" },
    })
    await submitEventForm("Add")

    fireEvent.click(screen.getByRole("button", { name: "Edit Standup" }))
    expect(screen.getByLabelText("Title")).toHaveValue("Standup")
    fireEvent.change(screen.getByLabelText("Title"), {
      target: { value: "Updated standup" },
    })
    await submitEventForm("Save")

    expect(screen.getByText("Updated standup")).toBeInTheDocument()
    expect(screen.getByText("All day")).toBeInTheDocument()

    fireEvent.click(
      screen.getByRole("button", { name: "Delete Updated standup" })
    )

    expect(screen.getByText("No events")).toBeInTheDocument()
    expect(document.querySelectorAll('[data-has-events="true"]')).toHaveLength(
      0
    )
  })

  it("creates and edits a multi-day event from the local form", async () => {
    render(<CalendarMenu />)

    fireEvent.click(screen.getByRole("button", { name: "Open calendar" }))
    await act(async () => {
      vi.advanceTimersByTime(100)
    })

    fireEvent.click(screen.getByRole("button", { name: "Add event" }))
    expect(
      within(screen.getByRole("group", { name: "Dates" })).getByRole("button")
    ).toHaveTextContent("24 Dec 2026")
    fireEvent.change(screen.getByLabelText("Title"), {
      target: { value: "Trip" },
    })
    await setEventRange(new Date(2026, 11, 24), new Date(2026, 11, 27))
    await submitEventForm("Add")

    expect(screen.getByText("Trip")).toBeInTheDocument()
    expect(screen.getByText("24 Dec 2026 – 27 Dec 2026")).toBeInTheDocument()
    expect(document.querySelectorAll('[data-has-events="true"]')).toHaveLength(
      4
    )
    expect(useEventsStore.getState().events[0]).toMatchObject({
      title: "Trip",
      date: "2026-12-24",
      endDate: "2026-12-27",
    })

    fireEvent.click(screen.getByRole("button", { name: "Edit Trip" }))
    expect(
      screen.queryByRole("button", { name: "Edit Trip" })
    ).not.toBeInTheDocument()
    expect(
      within(screen.getByRole("group", { name: "Dates" })).getByRole("button")
    ).toHaveTextContent("24 Dec 2026 – 27 Dec 2026")
    await setEventRange(new Date(2026, 11, 24), new Date(2026, 11, 26))
    await submitEventForm("Save")

    expect(screen.getByText("24 Dec 2026 – 26 Dec 2026")).toBeInTheDocument()
    expect(document.querySelectorAll('[data-has-events="true"]')).toHaveLength(
      3
    )
    expect(useEventsStore.getState().events[0]).toMatchObject({
      date: "2026-12-24",
      endDate: "2026-12-26",
    })
  })

  it("imports an ICS file, reports rejected events, and updates re-imports", async () => {
    render(<CalendarMenu />)

    fireEvent.click(screen.getByRole("button", { name: "Open calendar" }))
    await act(async () => {
      vi.advanceTimersByTime(100)
    })

    const input = screen.getByLabelText("Import ICS file")
    const clickSpy = vi.spyOn(input, "click").mockImplementation(() => {})
    fireEvent.click(screen.getByRole("button", { name: "Import ICS" }))
    expect(clickSpy).toHaveBeenCalled()
    await act(async () => {
      fireEvent.change(input, {
        target: { files: [icsFile(IMPORT_ICS)] },
      })
    })

    expect(screen.getByText("Imported planning")).toBeInTheDocument()
    expect(screen.getByText("24 Dec 2026 – 25 Dec 2026")).toBeInTheDocument()
    expect(
      screen.getByText("Imported 2 events, Rejected 2 events.")
    ).toBeInTheDocument()
    expect(document.querySelectorAll('[data-has-events="true"]')).toHaveLength(
      2
    )
    expect(useEventsStore.getState().events).toHaveLength(2)
    expect(useEventsStore.getState().events[0]).toMatchObject({
      title: "Imported planning",
      source: "ics",
      uid: "imported-1",
      sourceId: "team.ics",
      timezone: null,
    })

    await act(async () => {
      fireEvent.change(input, {
        target: { files: [icsFile(IMPORT_ICS)] },
      })
    })

    expect(
      screen.getByText("Updated 2 events, Rejected 2 events.")
    ).toBeInTheDocument()
    expect(useEventsStore.getState().events).toHaveLength(2)

    await act(async () => {
      fireEvent.change(input, {
        target: { files: [icsFile(VALID_ICS, "note.ics")] },
      })
    })
    expect(screen.getByText("Imported 1 event.")).toBeInTheDocument()
    expect(useEventsStore.getState().events).toHaveLength(3)
  })

  it("shows an open-ended event time without an end", async () => {
    const added = useEventsStore.getState().addEvent({
      title: "Open ended",
      date: "2026-12-24",
      endDate: "2026-12-24",
      startTime: "09:00",
      endTime: null,
      note: "",
    })
    expect(added.ok).toBe(true)

    render(<CalendarMenu />)
    fireEvent.click(screen.getByRole("button", { name: "Open calendar" }))
    await act(async () => {
      vi.advanceTimersByTime(100)
    })

    expect(screen.getByText("Open ended")).toBeInTheDocument()
    expect(screen.getByText("09:00")).toBeInTheDocument()
  })

  it("shows ICS import errors from invalid files, read failures, and the store", async () => {
    render(<CalendarMenu />)

    fireEvent.click(screen.getByRole("button", { name: "Open calendar" }))
    await act(async () => {
      vi.advanceTimersByTime(100)
    })

    const input = screen.getByLabelText("Import ICS file")
    await act(async () => {
      fireEvent.change(input, {
        target: { files: [icsFile("not a calendar")] },
      })
    })
    expect(
      screen.getByText("Not a valid ICS calendar file.")
    ).toBeInTheDocument()

    const oversized = icsFile(IMPORT_ICS, "huge.ics", () =>
      Promise.reject(new Error("should not read"))
    )
    Object.defineProperty(oversized, "size", {
      value: MAX_ICS_FILE_BYTES + 1,
    })
    await act(async () => {
      fireEvent.change(input, { target: { files: [oversized] } })
    })
    expect(
      screen.getByText("This calendar file is too large.")
    ).toBeInTheDocument()

    await act(async () => {
      fireEvent.change(input, {
        target: {
          files: [
            icsFile(IMPORT_ICS, "broken.ics", () =>
              Promise.reject(new Error("read failed"))
            ),
          ],
        },
      })
    })
    expect(
      screen.getByText("Could not read the selected file.")
    ).toBeInTheDocument()

    act(() => {
      useEventsStore.setState({
        importEvents: () => ({ ok: false, error: "Import failed." }),
      })
    })
    await act(async () => {
      fireEvent.change(input, {
        target: { files: [icsFile(IMPORT_ICS)] },
      })
    })
    expect(screen.getByText("Import failed.")).toBeInTheDocument()
  })

  it("ignores an empty file selection and resolves pending imports after unmount", async () => {
    let resolveRead: (value: string) => void = () => {}
    const pending = new Promise<string>((resolve) => {
      resolveRead = resolve
    })
    const { unmount } = render(<CalendarMenu />)

    fireEvent.click(screen.getByRole("button", { name: "Open calendar" }))
    await act(async () => {
      vi.advanceTimersByTime(100)
    })

    const input = screen.getByLabelText("Import ICS file")
    await act(async () => {
      fireEvent.change(input, { target: { files: [] } })
    })
    expect(screen.getByRole("button", { name: "Import ICS" })).toBeEnabled()

    await act(async () => {
      fireEvent.change(input, {
        target: { files: [icsFile(IMPORT_ICS, "team.ics", () => pending)] },
      })
    })
    expect(screen.getByRole("button", { name: "Importing…" })).toBeDisabled()

    unmount()
    await act(async () => {
      resolveRead(IMPORT_ICS)
      await pending
    })
    expect(useEventsStore.getState().events).toEqual([])
  })

  it("ignores file read failures after unmount", async () => {
    let rejectRead: (reason: Error) => void = () => {}
    const pending = new Promise<string>((_, reject) => {
      rejectRead = reject
    })
    const { unmount } = render(<CalendarMenu />)

    fireEvent.click(screen.getByRole("button", { name: "Open calendar" }))
    await act(async () => {
      vi.advanceTimersByTime(100)
    })

    const input = screen.getByLabelText("Import ICS file")
    await act(async () => {
      fireEvent.change(input, {
        target: { files: [icsFile(IMPORT_ICS, "broken.ics", () => pending)] },
      })
    })
    unmount()
    await act(async () => {
      rejectRead(new Error("read failed"))
      await pending.catch(() => {})
    })
    expect(useEventsStore.getState().events).toEqual([])
  })

  it("marks every day of a multi-day event and preserves its range while editing", async () => {
    const added = useEventsStore.getState().addEvent({
      title: "Trip",
      date: "2026-12-24",
      endDate: "2026-12-26",
      startTime: null,
      endTime: null,
      note: "",
    })
    expect(added.ok).toBe(true)

    render(<CalendarMenu />)

    fireEvent.click(screen.getByRole("button", { name: "Open calendar" }))
    await act(async () => {
      vi.advanceTimersByTime(100)
    })

    expect(screen.getByText("Trip")).toBeInTheDocument()
    expect(screen.getByText("24 Dec 2026 – 26 Dec 2026")).toBeInTheDocument()
    expect(document.querySelectorAll('[data-has-events="true"]')).toHaveLength(
      3
    )

    const day25Label = new Date(2026, 11, 25).toLocaleDateString()
    const day25 = document.querySelector<HTMLButtonElement>(
      `[data-day="${day25Label}"]`
    )
    expect(day25).not.toBeNull()
    fireEvent.click(day25!)

    expect(screen.getByText("Trip")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Edit Trip" }))
    fireEvent.change(screen.getByLabelText("Title"), {
      target: { value: "Long trip" },
    })
    await submitEventForm("Save")

    expect(screen.getByText("Long trip")).toBeInTheDocument()
    expect(document.querySelectorAll('[data-has-events="true"]')).toHaveLength(
      3
    )
    expect(useEventsStore.getState().events[0]).toMatchObject({
      title: "Long trip",
      date: "2026-12-24",
      endDate: "2026-12-26",
    })
  })

  it("shows validation errors from the event form", async () => {
    render(<CalendarMenu />)

    fireEvent.click(screen.getByRole("button", { name: "Open calendar" }))
    await act(async () => {
      vi.advanceTimersByTime(100)
    })

    fireEvent.click(screen.getByRole("button", { name: "Add event" }))
    await submitEventForm("Add")
    expect(screen.getByText("Title is required.")).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText("Title"), {
      target: { value: "Invalid range" },
    })
    await setEventTime("Start", "10", "00")
    await setEventTime("End", "09", "00")
    await submitEventForm("Add")
    expect(
      screen.getByText("End time must be after start time.")
    ).toBeInTheDocument()
  })

  it("shows validation errors for notes", async () => {
    render(<CalendarMenu />)

    fireEvent.click(screen.getByRole("button", { name: "Open calendar" }))
    await act(async () => {
      vi.advanceTimersByTime(100)
    })

    fireEvent.click(screen.getByRole("button", { name: "Add event" }))
    fireEvent.change(screen.getByLabelText("Title"), {
      target: { value: "Invalid details" },
    })
    fireEvent.change(screen.getByLabelText("Note"), {
      target: { value: "x".repeat(501) },
    })
    await submitEventForm("Add")

    expect(screen.getByText("Note is too long.")).toBeInTheDocument()
  })

  it("applies week start and event indicator settings to the calendar", async () => {
    useEventsStore.getState().addEvent({
      title: "Visible event",
      date: "2026-12-24",
      endDate: "2026-12-24",
      startTime: null,
      endTime: null,
      note: "",
    })
    render(<CalendarMenu />)

    fireEvent.click(screen.getByRole("button", { name: "Open calendar" }))
    await act(async () => {
      vi.advanceTimersByTime(100)
    })

    const weekdayHeaders = () =>
      Array.from(document.querySelectorAll("th[scope='col']")).map(
        (header) => header.textContent
      )
    expect(weekdayHeaders()[0]).toBe("Mon")
    expect(document.querySelectorAll('[data-has-events="true"]')).toHaveLength(
      1
    )
    expect(screen.getByText("Visible event")).toBeInTheDocument()

    act(() => {
      useSettingsStore.getState().setWeekStartsOn(0)
      useSettingsStore.getState().setShowEventIndicators(false)
    })

    expect(weekdayHeaders()[0]).toBe("Sun")
    expect(document.querySelectorAll('[data-has-events="true"]')).toHaveLength(
      0
    )
    expect(screen.getByText("Visible event")).toBeInTheDocument()
  })

  it("uses the configured new-event defaults for timed drafts", async () => {
    act(() => {
      useSettingsStore.getState().setDefaultEventTimed(true)
      useSettingsStore.getState().setDefaultEventTimes("13:15", "14:45")
    })
    render(<CalendarMenu />)

    fireEvent.click(screen.getByRole("button", { name: "Open calendar" }))
    await act(async () => {
      vi.advanceTimersByTime(100)
    })
    fireEvent.click(screen.getByRole("button", { name: "Add event" }))

    expect(
      within(screen.getByRole("group", { name: "Start" })).getByRole("button")
    ).toHaveTextContent("13:15")
    expect(
      within(screen.getByRole("group", { name: "End" })).getByRole("button")
    ).toHaveTextContent("14:45")
  })

  it("shows store errors from the event form", async () => {
    render(<CalendarMenu />)

    fireEvent.click(screen.getByRole("button", { name: "Open calendar" }))
    await act(async () => {
      vi.advanceTimersByTime(100)
    })

    fireEvent.click(screen.getByRole("button", { name: "Add event" }))
    fireEvent.change(screen.getByLabelText("Title"), {
      target: { value: "Blocked event" },
    })
    act(() => {
      useEventsStore.setState({
        addEvent: () => ({ ok: false, error: "Event could not be saved." }),
      })
    })
    await submitEventForm("Add")

    expect(screen.getByText("Event could not be saved.")).toBeInTheDocument()
  })
})
