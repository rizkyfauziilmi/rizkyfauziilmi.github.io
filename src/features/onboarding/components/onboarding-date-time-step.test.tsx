// @vitest-environment jsdom
import { fireEvent, render, screen, within } from "@testing-library/react"
import type { ComponentProps } from "react"

import { OnboardingDateTimeStep } from "@/features/onboarding/components/onboarding-date-time-step"

function renderStep(
  overrides: Partial<ComponentProps<typeof OnboardingDateTimeStep>> = {}
) {
  const props: ComponentProps<typeof OnboardingDateTimeStep> = {
    timeFormat: "24h",
    showSeconds: false,
    dateFormat: "dd MMM yyyy",
    source: "automatic",
    date: new Date(2026, 11, 27),
    time: "09:05",
    onTimeFormatChange: vi.fn(),
    onShowSecondsChange: vi.fn(),
    onDateFormatChange: vi.fn(),
    onSourceChange: vi.fn(),
    onDateChange: vi.fn(),
    onTimeChange: vi.fn(),
    onBack: vi.fn(),
    onNext: vi.fn(() => true),
    ...overrides,
  }
  return { ...render(<OnboardingDateTimeStep {...props} />), props }
}

function getTimeTrigger() {
  return within(screen.getByRole("group", { name: "Time" })).getByRole("button")
}

describe("OnboardingDateTimeStep", () => {
  it("forwards format, date format, source, time, and back changes", async () => {
    const { props } = renderStep({
      source: "manual",
      dateFormat: "yyyy-MM-dd",
    })

    expect(screen.getByLabelText("Date")).toHaveTextContent("2026-12-27")
    expect(screen.getByText(/2026-12-27, 09:05/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "12-hour" }))
    expect(props.onTimeFormatChange).toHaveBeenCalledWith("12h")

    fireEvent.click(screen.getByRole("switch", { name: "Show seconds" }))
    expect(props.onShowSecondsChange).toHaveBeenCalledWith(true)

    fireEvent.change(screen.getByLabelText("Custom format"), {
      target: { value: "dd/MM/yyyy" },
    })
    expect(props.onDateFormatChange).toHaveBeenCalledWith("dd/MM/yyyy")

    fireEvent.click(screen.getByRole("button", { name: "Automatic" }))
    expect(props.onSourceChange).toHaveBeenCalledWith("automatic")

    fireEvent.click(getTimeTrigger())
    const hourList = await screen.findByRole("listbox", { name: "Hour" })
    fireEvent.click(within(hourList).getByRole("option", { name: "10" }))
    expect(props.onTimeChange).toHaveBeenCalledWith("10:05")

    fireEvent.click(screen.getByRole("button", { name: "Back" }))
    expect(props.onBack).toHaveBeenCalledTimes(1)
  })

  it("previews and updates the seconds display choice", () => {
    const { props } = renderStep({
      source: "manual",
      showSeconds: true,
      timeFormat: "12h",
    })

    expect(screen.getByText(/9:05:00 AM/)).toBeInTheDocument()
    const secondsSwitch = screen.getByRole("switch", { name: "Show seconds" })
    expect(secondsSwitch).toHaveAttribute("aria-checked", "true")
    fireEvent.click(secondsSwitch)
    expect(props.onShowSecondsChange).toHaveBeenCalledWith(false)
  })

  it("rejects invalid date formats before committing", () => {
    const onNext = vi.fn(() => true)
    renderStep({
      dateFormat: "YYYY",
      onNext,
    })

    expect(screen.getByText("Invalid date format")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Next" }))

    expect(onNext).not.toHaveBeenCalled()
    expect(screen.getByText("Choose a valid date format.")).toBeInTheDocument()
  })

  it("rejects invalid manual drafts before committing", () => {
    const onNext = vi.fn(() => true)
    renderStep({
      source: "manual",
      time: "invalid",
      onNext,
    })

    expect(screen.getByText("Invalid date or time")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Next" }))

    expect(onNext).not.toHaveBeenCalled()
    expect(
      screen.getByText("Choose a valid date and time.")
    ).toBeInTheDocument()
  })

  it("shows an error when committing the draft fails", () => {
    const onNext = vi.fn(() => false)
    renderStep({ source: "manual", onNext })

    fireEvent.click(screen.getByRole("button", { name: "Next" }))

    expect(onNext).toHaveBeenCalledWith(new Date(2026, 11, 27, 9, 5))
    expect(
      screen.getByText("Could not apply these date and time settings.")
    ).toBeInTheDocument()
  })
})
