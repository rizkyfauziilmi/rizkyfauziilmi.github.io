// @vitest-environment jsdom
import { fireEvent, render, screen, within } from "@testing-library/react"

import { DateTimePicker } from "@/components/date-time-picker"
import { useSettingsStore } from "@/store/settings"

function getTimeTrigger() {
  return within(screen.getByRole("group", { name: "Time" })).getByRole("button")
}

describe("DateTimePicker", () => {
  it("renders date and time fields, applies errors, and changes time", async () => {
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
    expect(dateButton).toHaveTextContent("27 Dec 2026")
    expect(dateButton).toHaveAttribute("aria-invalid", "true")
    expect(dateButton).toHaveAttribute("aria-describedby", "manual-error")

    const timeTrigger = getTimeTrigger()
    expect(timeTrigger).toHaveTextContent("09:05 AM")
    expect(timeTrigger).toHaveAttribute("aria-invalid", "true")
    expect(timeTrigger).toHaveAttribute("aria-describedby", "manual-error")

    fireEvent.click(timeTrigger)
    const hourList = await screen.findByRole("listbox", { name: "Hour" })
    fireEvent.click(within(hourList).getByRole("option", { name: "10" }))
    expect(onTimeChange).toHaveBeenCalledWith("10:05")
  })

  it("opens the calendar, applies a custom date format, and updates the selected day", async () => {
    const onDateChange = vi.fn()
    render(
      <DateTimePicker
        id="manual"
        date={new Date(2026, 11, 27)}
        time="09:05"
        timeFormat="24h"
        dateFormat="EEEE, d MMMM yyyy"
        onDateChange={onDateChange}
        onTimeChange={vi.fn()}
      />
    )

    const dateButton = screen.getByLabelText("Date")
    expect(dateButton).toHaveTextContent("Sunday, 27 December 2026")
    fireEvent.click(dateButton)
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

  it("follows the configured start of week", async () => {
    useSettingsStore.setState({ weekStartsOn: 0 })
    render(
      <DateTimePicker
        id="manual"
        date={new Date(2026, 11, 27)}
        time="09:05"
        timeFormat="24h"
        onDateChange={vi.fn()}
        onTimeChange={vi.fn()}
      />
    )

    fireEvent.click(screen.getByLabelText("Date"))
    await screen.findByText("Choose date")
    expect(document.querySelector("th[scope='col']")).toHaveTextContent("Su")
  })
})
