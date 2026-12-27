// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react"

import { DateTimePicker } from "@/components/date-time-picker"

describe("DateTimePicker", () => {
  it("renders date and time fields, applies errors, and changes time", () => {
    const onDateChange = vi.fn()
    const onTimeChange = vi.fn()
    render(
      <DateTimePicker
        id="manual"
        date={new Date(2026, 11, 27)}
        time="09:05"
        timeFormat="12h"
        onDateChange={onDateChange}
        onTimeChange={onTimeChange}
        error="Bad date"
      />
    )

    const dateButton = screen.getByLabelText("Date")
    expect(dateButton).toHaveTextContent("Sunday 27 December 2026")
    expect(dateButton).toHaveAttribute("aria-invalid", "true")
    expect(dateButton).toHaveAttribute("aria-describedby", "manual-error")

    const hour = screen.getByLabelText("Time hour")
    expect(hour).toHaveValue("09")
    expect(screen.getByLabelText("Time period")).toHaveValue("AM")
    fireEvent.change(hour, { target: { value: "10" } })
    expect(onTimeChange).toHaveBeenCalledWith("10:05")
  })

  it("opens the calendar and updates the selected day", async () => {
    const onDateChange = vi.fn()
    render(
      <DateTimePicker
        id="manual"
        date={new Date(2026, 11, 27)}
        time="09:05"
        timeFormat="24h"
        onDateChange={onDateChange}
        onTimeChange={vi.fn()}
      />
    )

    fireEvent.click(screen.getByLabelText("Date"))
    expect(await screen.findByText("Choose date")).toBeInTheDocument()

    const days = document.querySelectorAll<HTMLButtonElement>(
      '[data-slot="calendar"] button[data-day]'
    )
    const targetDay = Array.from(days).find((button) =>
      button.getAttribute("data-day")?.endsWith("12/15/2026")
    )
    expect(targetDay).toBeTruthy()
    fireEvent.click(targetDay!)
    expect(onDateChange).toHaveBeenCalledTimes(1)
    expect(onDateChange.mock.calls[0]?.[0]).toBeInstanceOf(Date)
    expect(onDateChange.mock.calls[0]?.[0].getDate()).toBe(15)
  })
})
