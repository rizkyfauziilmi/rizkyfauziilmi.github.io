// @vitest-environment jsdom
import * as React from "react"
import { fireEvent, render, screen, within } from "@testing-library/react"

import { TimeField } from "@/components/time-field"
import type { TimeFormat } from "@/lib/system/os-clock"

function StatefulTimeField({
  initialValue,
  timeFormat,
  onChange,
  disabled = false,
}: {
  initialValue: string
  timeFormat: TimeFormat
  onChange: (value: string) => void
  disabled?: boolean
}) {
  const [value, setValue] = React.useState(initialValue)
  return (
    <TimeField
      id="schedule"
      label="Start"
      value={value}
      timeFormat={timeFormat}
      disabled={disabled}
      onChange={(next) => {
        setValue(next)
        onChange(next)
      }}
      className="custom-class"
      aria-describedby="schedule-help"
    />
  )
}

function renderStateful(
  initialValue: string,
  timeFormat: TimeFormat,
  disabled = false
) {
  const onChange = vi.fn<(value: string) => void>()
  render(
    <StatefulTimeField
      initialValue={initialValue}
      timeFormat={timeFormat}
      onChange={onChange}
      disabled={disabled}
    />
  )
  return onChange
}

function getTrigger(label = "Start") {
  return within(screen.getByRole("group", { name: label })).getByRole("button")
}

async function openPicker(label = "Start") {
  fireEvent.click(getTrigger(label))
  await screen.findByRole("listbox", { name: "Hour" })
}

function pickColumn(column: string, option: string) {
  const listbox = screen.getByRole("listbox", { name: column })
  fireEvent.click(within(listbox).getByRole("option", { name: option }))
}

describe("TimeField", () => {
  it("renders 24-hour picker columns and emits canonical HH:mm values", async () => {
    const onChange = renderStateful("00:05", "24h")

    const trigger = getTrigger("Start")
    expect(trigger).toHaveTextContent("00:05")
    expect(trigger).toHaveAttribute("aria-describedby", "schedule-help")
    expect(screen.getByRole("group", { name: "Start" })).toHaveClass(
      "custom-class"
    )

    await openPicker()
    expect(
      screen.queryByRole("listbox", { name: "AM/PM" })
    ).not.toBeInTheDocument()
    pickColumn("Hour", "13")
    expect(onChange).toHaveBeenLastCalledWith("13:05")
    expect(getTrigger("Start")).toHaveTextContent("13:05")

    pickColumn("Minute", "30")
    expect(onChange).toHaveBeenLastCalledWith("13:30")
    expect(getTrigger("Start")).toHaveTextContent("13:30")

    fireEvent.click(screen.getByRole("button", { name: "OK" }))
    expect(
      screen.queryByRole("listbox", { name: "Hour" })
    ).not.toBeInTheDocument()
  })

  it("displays 12-hour values with periods and converts changes back to 24-hour", async () => {
    const onChange = renderStateful("00:15", "12h")

    expect(getTrigger("Start")).toHaveTextContent("12:15 AM")
    await openPicker()
    expect(screen.getByRole("listbox", { name: "AM/PM" })).toBeInTheDocument()

    pickColumn("AM/PM", "PM")
    expect(onChange).toHaveBeenLastCalledWith("12:15")
    expect(getTrigger("Start")).toHaveTextContent("12:15 PM")

    pickColumn("Hour", "01")
    expect(onChange).toHaveBeenLastCalledWith("13:15")
    expect(getTrigger("Start")).toHaveTextContent("1:15 PM")

    pickColumn("Minute", "05")
    expect(onChange).toHaveBeenLastCalledWith("13:05")

    pickColumn("Hour", "12")
    expect(onChange).toHaveBeenLastCalledWith("12:05")
    expect(getTrigger("Start")).toHaveTextContent("12:05 PM")

    pickColumn("AM/PM", "AM")
    expect(onChange).toHaveBeenLastCalledWith("00:05")
    expect(getTrigger("Start")).toHaveTextContent("12:05 AM")
  })

  it("shows a placeholder and clears an optional value to an empty string", async () => {
    const onChange = vi.fn<(value: string) => void>()
    function ClearableTimeField() {
      const [value, setValue] = React.useState("")
      return (
        <TimeField
          id="event-time"
          label="Start"
          value={value}
          timeFormat="24h"
          clearable
          placeholder="All day"
          onChange={(next) => {
            setValue(next)
            onChange(next)
          }}
        />
      )
    }
    render(<ClearableTimeField />)

    const trigger = getTrigger("Start")
    expect(trigger).toHaveTextContent("All day")

    await openPicker("Start")
    pickColumn("Hour", "09")
    expect(onChange).toHaveBeenLastCalledWith("09:00")

    fireEvent.click(screen.getByRole("button", { name: "Clear" }))
    expect(onChange).toHaveBeenLastCalledWith("")
    expect(getTrigger("Start")).toHaveTextContent("All day")
  })

  it("falls back to midnight for malformed values and supports disabled mode", () => {
    render(
      <TimeField
        id="schedule"
        label="End"
        value="invalid"
        timeFormat="12h"
        onChange={vi.fn()}
        disabled
      />
    )

    const trigger = getTrigger("End")
    expect(trigger).toHaveTextContent("12:00 AM")
    expect(trigger).toBeDisabled()
    fireEvent.click(trigger)
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument()
  })
})
