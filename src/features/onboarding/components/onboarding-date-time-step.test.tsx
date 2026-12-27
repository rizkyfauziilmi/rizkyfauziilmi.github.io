// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react"
import type { ComponentProps } from "react"

import { OnboardingDateTimeStep } from "@/features/onboarding/components/onboarding-date-time-step"

function renderStep(
  overrides: Partial<ComponentProps<typeof OnboardingDateTimeStep>> = {}
) {
  const props: ComponentProps<typeof OnboardingDateTimeStep> = {
    timeFormat: "24h",
    source: "automatic",
    date: new Date(2026, 11, 27),
    time: "09:05",
    onTimeFormatChange: vi.fn(),
    onSourceChange: vi.fn(),
    onDateChange: vi.fn(),
    onTimeChange: vi.fn(),
    onBack: vi.fn(),
    onNext: vi.fn(() => true),
    ...overrides,
  }
  return { ...render(<OnboardingDateTimeStep {...props} />), props }
}

describe("OnboardingDateTimeStep", () => {
  it("forwards format, source, time, and back changes", () => {
    const { props } = renderStep({ source: "manual" })

    fireEvent.click(screen.getByRole("button", { name: "12-hour" }))
    expect(props.onTimeFormatChange).toHaveBeenCalledWith("12h")

    fireEvent.click(screen.getByRole("button", { name: "Automatic" }))
    expect(props.onSourceChange).toHaveBeenCalledWith("automatic")

    fireEvent.change(screen.getByLabelText("Time hour"), {
      target: { value: "10" },
    })
    expect(props.onTimeChange).toHaveBeenCalledWith("10:05")

    fireEvent.click(screen.getByRole("button", { name: "Back" }))
    expect(props.onBack).toHaveBeenCalledTimes(1)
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
