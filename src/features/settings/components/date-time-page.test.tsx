// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from "@testing-library/react"

import { DateTimePage } from "@/features/settings/components/date-time-page"
import { getClockNow, useClockStore } from "@/store/clock"

function getTimeTrigger() {
  return within(screen.getByRole("group", { name: "Time" })).getByRole("button")
}

function pickTime(column: string, option: string) {
  const listbox = screen.getByRole("listbox", { name: column })
  fireEvent.click(within(listbox).getByRole("option", { name: option }))
}

describe("DateTimePage", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 27, 9, 5, 0))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("switches time format and seconds display immediately across the page preview", () => {
    render(<DateTimePage />)

    expect(screen.getByText("27 Dec 2026, 09:05")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "24-hour" })).toHaveAttribute(
      "data-spacing",
      "2"
    )
    const secondsSwitch = screen.getByRole("switch", { name: "Show seconds" })
    expect(secondsSwitch).toHaveAttribute("aria-checked", "false")

    fireEvent.click(secondsSwitch)
    expect(useClockStore.getState().showSeconds).toBe(true)
    expect(screen.getByText("27 Dec 2026, 09:05:00")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "24-hour" }))
    expect(useClockStore.getState().timeFormat).toBe("24h")

    fireEvent.click(screen.getByRole("button", { name: "12-hour" }))

    expect(useClockStore.getState().timeFormat).toBe("12h")
    expect(screen.getByText("27 Dec 2026, 9:05:00 AM")).toBeInTheDocument()

    fireEvent.click(secondsSwitch)
    expect(useClockStore.getState().showSeconds).toBe(false)
    expect(screen.getByText("27 Dec 2026, 9:05 AM")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "24-hour" }))
    expect(useClockStore.getState().timeFormat).toBe("24h")
    expect(screen.getByText("27 Dec 2026, 09:05")).toBeInTheDocument()
  })

  it("applies valid custom date formats and rejects invalid ones", () => {
    render(<DateTimePage />)

    expect(screen.getByText("27 Dec 2026")).toBeInTheDocument()
    const input = screen.getByLabelText("Custom format")
    expect(input).toHaveValue("dd MMM yyyy")

    fireEvent.change(input, { target: { value: "yyyy-MM-dd" } })
    expect(useClockStore.getState().dateFormat).toBe("yyyy-MM-dd")
    expect(screen.getByText("2026-12-27")).toBeInTheDocument()
    expect(screen.getByText("2026-12-27, 09:05")).toBeInTheDocument()

    fireEvent.change(input, { target: { value: "YYYY" } })
    expect(useClockStore.getState().dateFormat).toBe("yyyy-MM-dd")
    expect(input).toHaveAttribute("aria-invalid", "true")
    expect(
      screen.getByText(
        "Use valid date-fns tokens, such as yyyy, MMM, dd, or EEE."
      )
    ).toBeInTheDocument()
    expect(screen.getByText("2026-12-27")).toBeInTheDocument()

    fireEvent.change(input, { target: { value: "dd/MM/yyyy" } })
    expect(useClockStore.getState().dateFormat).toBe("dd/MM/yyyy")
    expect(screen.getByText("27/12/2026")).toBeInTheDocument()
  })

  it("edits a manual draft, applies it, and returns to automatic time", async () => {
    render(<DateTimePage />)

    expect(
      screen.getByText("Uses this browser's local time and time zone.")
    ).toBeInTheDocument()
    expect(screen.queryByLabelText("Date")).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Manual" }))
    fireEvent.click(screen.getByRole("button", { name: "Manual" }))
    expect(useClockStore.getState().clockMode).toBe("automatic")
    expect(screen.getByLabelText("Date")).toHaveTextContent("27 Dec 2026")
    expect(getTimeTrigger()).toHaveTextContent("09:05")

    fireEvent.click(screen.getByLabelText("Date"))
    const days = document.querySelectorAll<HTMLButtonElement>(
      '[data-slot="calendar"] button[data-day]'
    )
    const targetDay = Array.from(days).find((button) =>
      button.getAttribute("data-day")?.endsWith("12/28/2026")
    )
    expect(targetDay).toBeTruthy()
    fireEvent.click(targetDay!)
    expect(screen.getByLabelText("Date")).toHaveTextContent("28 Dec 2026")
    expect(screen.getByText("28 Dec 2026, 09:05")).toBeInTheDocument()

    fireEvent.click(getTimeTrigger())
    await act(async () => {
      vi.advanceTimersByTime(100)
    })
    expect(screen.getByRole("listbox", { name: "Hour" })).toBeInTheDocument()
    pickTime("Hour", "10")
    pickTime("Minute", "30")
    expect(screen.getByText("28 Dec 2026, 10:30")).toBeInTheDocument()
    expect(useClockStore.getState().clockMode).toBe("automatic")
    fireEvent.click(screen.getByRole("button", { name: "OK" }))

    fireEvent.click(screen.getByRole("button", { name: "Apply" }))

    expect(useClockStore.getState().clockMode).toBe("manual")
    expect(getClockNow()).toBe(new Date(2026, 11, 28, 10, 30, 0).getTime())
    expect(
      screen.getByRole("button", { name: "Use automatic time" })
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Use automatic time" }))
    expect(useClockStore.getState().clockMode).toBe("automatic")
    expect(useClockStore.getState().manualOffsetMs).toBe(0)
    expect(screen.queryByLabelText("Date")).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Manual" }))
    fireEvent.click(screen.getByRole("button", { name: "Automatic" }))
    expect(useClockStore.getState().clockMode).toBe("automatic")
    expect(screen.queryByLabelText("Date")).not.toBeInTheDocument()
  })

  it("uses the selected 12-hour format when editing and saving manual time", async () => {
    render(<DateTimePage />)

    fireEvent.click(screen.getByRole("button", { name: "12-hour" }))
    fireEvent.click(screen.getByRole("button", { name: "Manual" }))

    expect(getTimeTrigger()).toHaveTextContent("9:05 AM")
    fireEvent.click(getTimeTrigger())
    await act(async () => {
      vi.advanceTimersByTime(100)
    })
    pickTime("AM/PM", "PM")

    expect(screen.getByText("27 Dec 2026, 9:05 PM")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "OK" }))
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "Apply" }))
    })

    expect(useClockStore.getState()).toMatchObject({
      timeFormat: "12h",
      clockMode: "manual",
    })
    expect(getClockNow()).toBe(new Date(2026, 11, 27, 21, 5, 0).getTime())
  })
})
