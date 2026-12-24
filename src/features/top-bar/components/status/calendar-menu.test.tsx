// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react"

import { CalendarMenu } from "@/features/top-bar/components/status/calendar-menu"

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

    expect(trigger).toHaveTextContent("24 Dec, 09:05")

    fireEvent.click(trigger)
    await act(async () => {
      vi.advanceTimersByTime(100)
    })

    expect(screen.getByText("09:05:07")).toBeInTheDocument()
    expect(screen.getByText("Thursday 24 December 2026")).toBeInTheDocument()
    expect(screen.getByText("No events")).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Events" })).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(1000)
    })

    expect(screen.getByText("09:05:08")).toBeInTheDocument()

    unmount()
    expect(clearInterval).toHaveBeenCalled()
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
