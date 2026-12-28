// @vitest-environment jsdom
import * as React from "react"
import { Profiler } from "react"
import { act, fireEvent, render, screen, within } from "@testing-library/react"

import { DateRangeField } from "@/components/date-range-field"
import { useSettingsStore } from "@/store/settings"

function StatefulDateRangeField({
  initialStart,
  initialEnd,
  dateFormat,
  disabled = false,
  invalid = false,
  onChange,
}: {
  initialStart: string
  initialEnd: string
  dateFormat?: string
  disabled?: boolean
  invalid?: boolean
  onChange: (start: string, end: string) => void
}) {
  const [range, setRange] = React.useState({
    start: initialStart,
    end: initialEnd,
  })
  return (
    <DateRangeField
      id="event-dates"
      label="Dates"
      startValue={range.start}
      endValue={range.end}
      dateFormat={dateFormat}
      disabled={disabled}
      invalid={invalid}
      onChange={(start, end) => {
        setRange({ start, end })
        onChange(start, end)
      }}
      className="custom-class"
      aria-describedby="event-dates-help"
    />
  )
}

function getTrigger() {
  return within(screen.getByRole("group", { name: "Dates" })).getByRole(
    "button"
  )
}

function clickDay(date: Date) {
  const day = document.querySelector<HTMLButtonElement>(
    `[data-day="${date.toLocaleDateString()}"]`
  )
  expect(day).not.toBeNull()
  fireEvent.click(day!)
}

async function openPicker() {
  fireEvent.click(getTrigger())
  await act(async () => {
    vi.advanceTimersByTime(100)
  })
}

describe("DateRangeField", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 28, 9, 0, 0))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("shows a full-width dual-month popover and emits ordered range date keys", async () => {
    const onChange = vi.fn<(start: string, end: string) => void>()
    render(
      <StatefulDateRangeField
        initialStart="2026-12-29"
        initialEnd="2026-12-29"
        dateFormat="d MMM yyyy"
        onChange={onChange}
      />
    )

    const trigger = getTrigger()
    expect(trigger).toHaveTextContent("29 Dec 2026")
    expect(trigger).toHaveClass("w-full")
    expect(trigger).toHaveAttribute("aria-describedby", "event-dates-help")
    expect(screen.getByRole("group", { name: "Dates" })).toHaveClass(
      "custom-class"
    )

    await openPicker()
    const dialog = screen.getByRole("dialog", { name: "Dates" })
    expect(within(dialog).getByText("December 2026")).toBeInTheDocument()
    expect(within(dialog).getByText("January 2027")).toBeInTheDocument()

    const day27 = dialog.querySelector<HTMLButtonElement>(
      `[data-day="${new Date(2026, 11, 27).toLocaleDateString()}"]`
    )
    expect(day27).not.toBeDisabled()

    clickDay(new Date(2026, 11, 30))
    expect(onChange).toHaveBeenLastCalledWith("2026-12-29", "2026-12-30")
    clickDay(new Date(2026, 11, 31))
    expect(onChange).toHaveBeenLastCalledWith("2026-12-29", "2026-12-31")
    expect(getTrigger()).toHaveTextContent("29 Dec 2026 – 31 Dec 2026")

    clickDay(new Date(2026, 11, 28))
    expect(onChange).toHaveBeenLastCalledWith("2026-12-28", "2026-12-31")
    expect(getTrigger()).toHaveTextContent("28 Dec 2026 – 31 Dec 2026")
    expect(screen.getByRole("dialog", { name: "Dates" })).toBeInTheDocument()

    fireEvent.click(getTrigger())
    await act(async () => {
      vi.advanceTimersByTime(100)
    })
    expect(screen.queryByRole("dialog", { name: "Dates" })).toBeNull()
  })

  it("does not re-render the open calendar on clock ticks", async () => {
    const onRender = vi.fn()
    render(
      <Profiler id="date-range" onRender={onRender}>
        <StatefulDateRangeField
          initialStart="2026-12-28"
          initialEnd="2026-12-28"
          onChange={vi.fn()}
        />
      </Profiler>
    )

    await openPicker()
    const renders = onRender.mock.calls.length
    await act(async () => {
      vi.advanceTimersByTime(1000)
    })
    expect(onRender).toHaveBeenCalledTimes(renders)
  })

  it("allows selecting a range before today", async () => {
    const onChange = vi.fn<(start: string, end: string) => void>()
    render(
      <StatefulDateRangeField
        initialStart="2026-12-28"
        initialEnd="2026-12-28"
        onChange={onChange}
      />
    )

    await openPicker()
    clickDay(new Date(2026, 11, 20))
    expect(onChange).toHaveBeenLastCalledWith("2026-12-20", "2026-12-28")
    clickDay(new Date(2026, 11, 22))
    expect(onChange).toHaveBeenLastCalledWith("2026-12-20", "2026-12-22")
    expect(getTrigger()).toHaveTextContent("20 Dec 2026 – 22 Dec 2026")
  })

  it("supports a single-day range", async () => {
    const onChange = vi.fn<(start: string, end: string) => void>()
    render(
      <StatefulDateRangeField
        initialStart="2026-12-28"
        initialEnd="2026-12-28"
        onChange={onChange}
      />
    )

    expect(getTrigger()).toHaveTextContent("28 Dec 2026")
    await openPicker()
    clickDay(new Date(2026, 11, 29))
    expect(onChange).toHaveBeenLastCalledWith("2026-12-28", "2026-12-29")
    expect(getTrigger()).toHaveTextContent("28 Dec 2026 – 29 Dec 2026")
  })

  it("follows the configured start of week and exposes invalid/disabled state", async () => {
    act(() => {
      useSettingsStore.setState({ weekStartsOn: 0 })
    })
    const { unmount } = render(
      <StatefulDateRangeField
        initialStart="2026-12-29"
        initialEnd="2026-12-29"
        onChange={vi.fn()}
      />
    )

    await openPicker()
    expect(document.querySelector("th[scope='col']")).toHaveTextContent("Su")
    fireEvent.click(getTrigger())
    await act(async () => {
      vi.advanceTimersByTime(100)
    })
    act(() => {
      useSettingsStore.setState({ weekStartsOn: 1 })
    })
    await openPicker()
    expect(document.querySelector("th[scope='col']")).toHaveTextContent("Mo")
    unmount()

    const singleDay = render(
      <StatefulDateRangeField
        initialStart="2026-12-29"
        initialEnd=""
        onChange={vi.fn()}
      />
    )
    expect(getTrigger()).toHaveTextContent("29 Dec 2026")
    singleDay.unmount()

    render(
      <StatefulDateRangeField
        initialStart="2026-02-30"
        initialEnd=""
        disabled
        invalid
        onChange={vi.fn()}
      />
    )
    const trigger = getTrigger()
    expect(trigger).toHaveTextContent("Pick a date range")
    expect(trigger).toHaveAttribute("aria-invalid", "true")
    expect(trigger).toBeDisabled()
  })
})
