// @vitest-environment jsdom
import { fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { CalendarPage } from "@/features/settings/components/calendar-page"
import { useEventsStore } from "@/store/events"
import { useSettingsStore } from "@/store/settings"

const importedEvent = {
  title: "Imported",
  date: "2026-12-25",
  endDate: "2026-12-25",
  startTime: null,
  endTime: null,
  note: "",
  source: "ics" as const,
  uid: "ics-1",
  sourceId: "team.ics",
  timezone: null,
  updatedAt: "2026-12-24T08:00:00.000Z",
}

async function pickTime(label: string, hour: string) {
  const group = screen.getByRole("group", { name: label })
  fireEvent.click(within(group).getByRole("button"))
  const hourList = await screen.findByRole("listbox", { name: "Hour" })
  fireEvent.click(within(hourList).getByRole("option", { name: hour }))
  fireEvent.click(screen.getByRole("button", { name: "OK" }))
  const minuteList = screen.queryByRole("listbox", { name: "Minute" })
  if (minuteList) {
    fireEvent.click(within(minuteList).getByRole("option", { name: "00" }))
    fireEvent.click(screen.getByRole("button", { name: "OK" }))
  }
}

describe("CalendarPage", () => {
  it("updates display and new-event default settings", async () => {
    const user = userEvent.setup()
    render(<CalendarPage />)

    expect(
      screen.getByRole("heading", { name: "Calendar" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Start of week" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "New event defaults" })
    ).toBeInTheDocument()

    const sunday = screen.getByRole("button", { name: "Sunday" })
    const monday = screen.getByRole("button", { name: "Monday" })
    expect(monday).toHaveAttribute("aria-pressed", "true")
    await user.click(sunday)
    expect(useSettingsStore.getState().weekStartsOn).toBe(0)
    expect(sunday).toHaveAttribute("aria-pressed", "true")

    const indicators = screen.getByRole("switch", {
      name: "Show event indicators",
    })
    await user.click(indicators)
    expect(useSettingsStore.getState().showEventIndicators).toBe(false)

    expect(screen.queryByRole("group", { name: "Default start" })).toBeNull()
    await user.click(screen.getByRole("button", { name: "Timed" }))
    expect(useSettingsStore.getState().defaultEventTimed).toBe(true)
    expect(
      within(screen.getByRole("group", { name: "Default start" })).getByRole(
        "button"
      )
    ).toHaveTextContent("09:00")
    expect(
      within(screen.getByRole("group", { name: "Default end" })).getByRole(
        "button"
      )
    ).toHaveTextContent("10:00")

    await pickTime("Default end", "08")
    expect(
      screen.getByText("End time must be after start time.")
    ).toBeInTheDocument()
    expect(useSettingsStore.getState()).toMatchObject({
      defaultEventStartTime: "09:00",
      defaultEventEndTime: "10:00",
    })

    await pickTime("Default end", "11")
    expect(
      screen.queryByText("End time must be after start time.")
    ).not.toBeInTheDocument()
    expect(useSettingsStore.getState()).toMatchObject({
      defaultEventStartTime: "09:00",
      defaultEventEndTime: "11:00",
    })

    await pickTime("Default start", "12")
    expect(
      screen.getByText("End time must be after start time.")
    ).toBeInTheDocument()
    expect(useSettingsStore.getState()).toMatchObject({
      defaultEventStartTime: "09:00",
      defaultEventEndTime: "11:00",
    })

    await pickTime("Default start", "10")
    expect(useSettingsStore.getState().defaultEventStartTime).toBe("10:00")
    expect(
      screen.queryByText("End time must be after start time.")
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "All day" }))
    expect(useSettingsStore.getState().defaultEventTimed).toBe(false)
    expect(screen.queryByRole("group", { name: "Default start" })).toBeNull()
  })

  it("renders imported calendars with items and confirms source removal", async () => {
    const user = userEvent.setup()
    useEventsStore.getState().addEvent({
      title: "Local event",
      date: "2026-12-24",
      endDate: "2026-12-24",
      startTime: null,
      endTime: null,
      note: "",
    })
    useEventsStore
      .getState()
      .importEvents([
        importedEvent,
        { ...importedEvent, uid: "ics-2" },
        { ...importedEvent, uid: "ics-3", sourceId: "other.ics" },
      ])
    render(<CalendarPage />)

    expect(
      screen.getByRole("heading", { name: "Imported calendars" })
    ).toBeInTheDocument()
    expect(screen.getByText("team.ics")).toBeInTheDocument()
    expect(screen.getByText("2 events")).toBeInTheDocument()
    expect(screen.getByText("other.ics")).toBeInTheDocument()
    expect(screen.getByText("1 event")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Remove team.ics" }))
    expect(screen.getByText("Remove imported calendar?")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Cancel" }))
    expect(useEventsStore.getState().events).toHaveLength(4)

    await user.click(screen.getByRole("button", { name: "Remove team.ics" }))
    await user.click(screen.getByRole("button", { name: "Remove" }))
    expect(screen.queryByText("team.ics")).not.toBeInTheDocument()
    expect(screen.getByText("other.ics")).toBeInTheDocument()
    expect(useEventsStore.getState().events).toHaveLength(2)

    await user.click(screen.getByRole("button", { name: "Clear all events" }))
    expect(screen.getByText("Clear all events?")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Cancel" }))
    expect(useEventsStore.getState().events).toHaveLength(2)

    await user.click(screen.getByRole("button", { name: "Clear all events" }))
    await user.click(screen.getByRole("button", { name: "Clear all" }))
    expect(useEventsStore.getState().events).toEqual([])
    expect(screen.getByText("No imported calendars")).toBeInTheDocument()
    expect(screen.getByText("No events stored.")).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Clear all events" })
    ).toBeDisabled()
  })
})
