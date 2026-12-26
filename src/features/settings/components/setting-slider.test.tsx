// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react"

import { SettingSlider } from "@/features/settings/components/setting-slider"

function getSliderInput(groupName: string) {
  const group = screen.getByRole("group", { name: groupName })
  const input = group.querySelector('input[type="range"]')
  if (!(input instanceof HTMLInputElement)) {
    throw new Error(`Missing range input for ${groupName}`)
  }
  return input
}

describe("SettingSlider", () => {
  it("renders a labeled slider with a percentage readout and reports changes", () => {
    const onChange = vi.fn()
    render(
      <SettingSlider
        label="Brightness"
        value={40}
        onChange={onChange}
        description="Dim the desktop."
      />
    )

    expect(screen.getByText("Brightness")).toBeInTheDocument()
    expect(screen.getByText("40%")).toBeInTheDocument()
    expect(screen.getByText("Dim the desktop.")).toBeInTheDocument()

    const slider = getSliderInput("Brightness")
    expect(slider).toHaveAttribute("min", "0")
    expect(slider).toHaveAttribute("max", "100")
    expect(slider).toHaveAttribute("step", "1")
    expect(slider).toHaveAttribute("aria-labelledby")

    fireEvent.change(slider, { target: { value: "75" } })
    expect(onChange).toHaveBeenCalledWith(75)
  })

  it("supports custom ranges, steps, and formatting", () => {
    const onChange = vi.fn()
    const formatValue = vi.fn((value: number) => `${value} K`)
    render(
      <SettingSlider
        label="Color temperature"
        value={3500}
        min={2000}
        max={6500}
        step={100}
        formatValue={formatValue}
        onChange={onChange}
      />
    )

    expect(screen.getByText("3500 K")).toBeInTheDocument()
    const slider = getSliderInput("Color temperature")
    expect(slider).toHaveAttribute("min", "2000")
    expect(slider).toHaveAttribute("max", "6500")
    expect(slider).toHaveAttribute("step", "100")

    fireEvent.change(slider, { target: { value: "4200" } })
    expect(onChange).toHaveBeenCalledWith(4200)
  })

  it("rounds percentage readouts", () => {
    render(<SettingSlider label="Strength" value={42.6} onChange={vi.fn()} />)

    expect(screen.getByText("43%")).toBeInTheDocument()
  })
})
