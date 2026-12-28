// @vitest-environment jsdom
import * as React from "react"
import { fireEvent, render, screen, within } from "@testing-library/react"

import { DateField } from "@/components/date-field"
import { useSettingsStore } from "@/store/settings"

function StatefulDateField({
  initialValue,
  dateFormat,
  disabled = false,
  invalid = false,
  onChange,
}: {
  initialValue: string
  dateFormat?: string
  disabled?: boolean
  invalid?: boolean
  onChange: (value: string) => void
}) {
  const [value, setValue] = React.useState(initialValue)
  return (
    <DateField
      id="event-date"
      label="Start date"
      value={value}
      dateFormat={dateFormat}
      disabled={disabled}
      invalid={invalid}
      onChange={(next) => {
        setValue(next)
        onChange(next)
      }}
      className="custom-class"
      aria-describedby="event-date-help"
    />
  )
}

function getTrigger(label = "Start date") {
  return within(screen.getByRole("group", { name: label })).getByRole("button")
}

describe("DateField", () => {
  it("formats selected dates and emits canonical yyyy-MM-dd values", () => {
    const onChange = vi.fn<(value: string) => void>()
    render(
      <StatefulDateField
        initialValue="2026-12-24"
        dateFormat="d MMM yyyy"
        onChange={onChange}
      />
    )

    const trigger = getTrigger()
    expect(trigger).toHaveTextContent("24 Dec 2026")
    expect(trigger).toHaveAttribute("aria-describedby", "event-date-help")
    expect(screen.getByRole("group", { name: "Start date" })).toHaveClass(
      "custom-class"
    )

    fireEvent.click(trigger)
    const day26 = document.querySelector<HTMLButtonElement>(
      `[data-day="${new Date(2026, 11, 26).toLocaleDateString()}"]`
    )
    expect(day26).not.toBeNull()
    fireEvent.click(day26!)

    expect(onChange).toHaveBeenCalledWith("2026-12-26")
    expect(getTrigger()).toHaveTextContent("26 Dec 2026")
  })

  it("follows the configured start of week", () => {
    useSettingsStore.setState({ weekStartsOn: 0 })
    render(<StatefulDateField initialValue="2026-12-24" onChange={vi.fn()} />)

    fireEvent.click(getTrigger())
    expect(document.querySelector("th[scope='col']")).toHaveTextContent("Su")

    fireEvent.click(getTrigger())
    useSettingsStore.setState({ weekStartsOn: 1 })
    fireEvent.click(getTrigger())
    expect(document.querySelector("th[scope='col']")).toHaveTextContent("Mo")
  })

  it("shows placeholder for empty or invalid keys and exposes invalid/disabled state", () => {
    const onChange = vi.fn<(value: string) => void>()
    render(
      <StatefulDateField
        initialValue="2026-02-30"
        invalid
        disabled
        onChange={onChange}
      />
    )

    const trigger = getTrigger()
    expect(trigger).toHaveTextContent("Pick a date")
    expect(trigger).toHaveAttribute("aria-invalid", "true")
    expect(trigger).toBeDisabled()
  })
})
