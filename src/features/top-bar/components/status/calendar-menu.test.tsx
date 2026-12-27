// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react"

import { CalendarMenu } from "@/features/top-bar/components/status/calendar-menu"
import { useClockStore } from "@/store/clock"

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
})
