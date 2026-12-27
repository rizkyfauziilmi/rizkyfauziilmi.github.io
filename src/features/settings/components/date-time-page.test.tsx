// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react"

import { DateTimePage } from "@/features/settings/components/date-time-page"
import { getClockNow, useClockStore } from "@/store/clock"

describe("DateTimePage", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 27, 9, 5, 0))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("switches time format immediately across the page preview", () => {
    render(<DateTimePage />)

    expect(screen.getByText("27 Dec, 09:05")).toBeInTheDocument()
    expect(screen.getByText(/09:05:00/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "12-hour" }))

    expect(useClockStore.getState().timeFormat).toBe("12h")
    expect(screen.getByText("27 Dec, 9:05 AM")).toBeInTheDocument()
    expect(screen.getByText(/9:05:00 AM/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "24-hour" }))
    expect(useClockStore.getState().timeFormat).toBe("24h")
    expect(screen.getByText("27 Dec, 09:05")).toBeInTheDocument()
  })

  it("edits a manual draft, applies it, and returns to automatic time", () => {
    render(<DateTimePage />)

    expect(
      screen.getByText("Uses this browser's local time and time zone.")
    ).toBeInTheDocument()
    expect(screen.queryByLabelText("Date")).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Manual" }))
    expect(useClockStore.getState().clockMode).toBe("automatic")
    expect(screen.getByLabelText("Date")).toHaveTextContent(
      "Sunday 27 December 2026"
    )
    expect(screen.getByLabelText("Time hour")).toHaveValue("09")
    expect(screen.getByLabelText("Time minute")).toHaveValue("05")

    fireEvent.change(screen.getByLabelText("Time hour"), {
      target: { value: "10" },
    })
    fireEvent.change(screen.getByLabelText("Time minute"), {
      target: { value: "30" },
    })
    expect(screen.getByText("27 Dec, 10:30")).toBeInTheDocument()
    expect(useClockStore.getState().clockMode).toBe("automatic")

    fireEvent.click(screen.getByRole("button", { name: "Apply" }))

    expect(useClockStore.getState().clockMode).toBe("manual")
    expect(getClockNow()).toBe(new Date(2026, 11, 27, 10, 30, 0).getTime())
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

  it("uses the selected 12-hour format when editing and saving manual time", () => {
    render(<DateTimePage />)

    fireEvent.click(screen.getByRole("button", { name: "12-hour" }))
    fireEvent.click(screen.getByRole("button", { name: "Manual" }))

    expect(screen.getByLabelText("Time hour")).toHaveValue("09")
    expect(screen.getByLabelText("Time period")).toHaveValue("AM")

    fireEvent.change(screen.getByLabelText("Time period"), {
      target: { value: "PM" },
    })

    expect(screen.getByText("27 Dec, 9:05 PM")).toBeInTheDocument()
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
