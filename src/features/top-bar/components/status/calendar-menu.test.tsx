// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from "@testing-library/react"

import { CalendarMenu } from "@/features/top-bar/components/status/calendar-menu"
import { useClockStore } from "@/store/clock"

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
    fireEvent.click(screen.getByRole("button", { name: "Add" }))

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
    fireEvent.click(screen.getByRole("button", { name: "Add" }))

    fireEvent.click(screen.getByRole("button", { name: "Edit Standup" }))
    expect(screen.getByLabelText("Title")).toHaveValue("Standup")
    fireEvent.change(screen.getByLabelText("Title"), {
      target: { value: "Updated standup" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Save" }))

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

  it("shows validation errors from the event form", async () => {
    render(<CalendarMenu />)

    fireEvent.click(screen.getByRole("button", { name: "Open calendar" }))
    await act(async () => {
      vi.advanceTimersByTime(100)
    })

    fireEvent.click(screen.getByRole("button", { name: "Add event" }))
    fireEvent.click(screen.getByRole("button", { name: "Add" }))
    expect(screen.getByText("Title is required.")).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText("Title"), {
      target: { value: "Invalid range" },
    })
    await setEventTime("Start", "10", "00")
    await setEventTime("End", "09", "00")
    fireEvent.click(screen.getByRole("button", { name: "Add" }))
    expect(
      screen.getByText("End time must be after start time.")
    ).toBeInTheDocument()
  })
})
