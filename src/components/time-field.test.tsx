// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react"

import { TimeField } from "@/components/time-field"
import type { TimeFormat } from "@/lib/system/os-clock"

function renderField(
  value: string,
  timeFormat: TimeFormat,
  onChange = vi.fn<(value: string) => void>()
) {
  const result = render(
    <TimeField
      id="schedule"
      label="Start"
      value={value}
      timeFormat={timeFormat}
      onChange={onChange}
      className="custom-class"
      aria-describedby="schedule-help"
    />
  )
  return { ...result, onChange }
}

describe("TimeField", () => {
  it("renders 24-hour selects and emits canonical HH:mm values", () => {
    const { onChange } = renderField("00:05", "24h")

    const hour = screen.getByLabelText("Start hour")
    const minute = screen.getByLabelText("Start minute")
    expect(hour).toHaveValue("00")
    expect(minute).toHaveValue("05")
    expect(screen.queryByLabelText("Start period")).not.toBeInTheDocument()
    expect(hour).toHaveAttribute("aria-describedby", "schedule-help")
    expect(screen.getByRole("group", { name: "Start" })).toHaveClass(
      "custom-class"
    )

    fireEvent.change(hour, { target: { value: "13" } })
    expect(onChange).toHaveBeenLastCalledWith("13:05")

    fireEvent.change(minute, { target: { value: "30" } })
    expect(onChange).toHaveBeenLastCalledWith("00:30")
  })

  it("displays 12-hour values with periods and converts changes back to 24-hour", () => {
    const { onChange, rerender } = renderField("00:15", "12h")

    const hour = screen.getByLabelText("Start hour")
    const minute = screen.getByLabelText("Start minute")
    const period = screen.getByLabelText("Start period")
    expect(hour).toHaveValue("12")
    expect(minute).toHaveValue("15")
    expect(period).toHaveValue("AM")

    fireEvent.change(period, { target: { value: "PM" } })
    expect(onChange).toHaveBeenLastCalledWith("12:15")

    rerender(
      <TimeField
        id="schedule"
        label="Start"
        value="12:15"
        timeFormat="12h"
        onChange={onChange}
      />
    )
    fireEvent.change(screen.getByLabelText("Start hour"), {
      target: { value: "01" },
    })
    expect(onChange).toHaveBeenLastCalledWith("13:15")

    rerender(
      <TimeField
        id="schedule"
        label="Start"
        value="13:15"
        timeFormat="12h"
        onChange={onChange}
      />
    )
    fireEvent.change(screen.getByLabelText("Start minute"), {
      target: { value: "05" },
    })
    expect(onChange).toHaveBeenLastCalledWith("13:05")

    rerender(
      <TimeField
        id="schedule"
        label="Start"
        value="21:30"
        timeFormat="12h"
        onChange={onChange}
      />
    )
    expect(screen.getByLabelText("Start hour")).toHaveValue("09")
    expect(screen.getByLabelText("Start minute")).toHaveValue("30")
    expect(screen.getByLabelText("Start period")).toHaveValue("PM")

    fireEvent.change(screen.getByLabelText("Start hour"), {
      target: { value: "12" },
    })
    expect(onChange).toHaveBeenLastCalledWith("12:30")

    rerender(
      <TimeField
        id="schedule"
        label="Start"
        value="12:30"
        timeFormat="12h"
        onChange={onChange}
      />
    )
    fireEvent.change(screen.getByLabelText("Start period"), {
      target: { value: "AM" },
    })
    expect(onChange).toHaveBeenLastCalledWith("00:30")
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

    expect(screen.getByLabelText("End hour")).toHaveValue("12")
    expect(screen.getByLabelText("End minute")).toHaveValue("00")
    expect(screen.getByLabelText("End period")).toHaveValue("AM")
    expect(screen.getByLabelText("End hour")).toBeDisabled()
    expect(screen.getByLabelText("End minute")).toBeDisabled()
    expect(screen.getByLabelText("End period")).toBeDisabled()
  })
})
