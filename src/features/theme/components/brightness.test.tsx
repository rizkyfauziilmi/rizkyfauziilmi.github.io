// @vitest-environment jsdom
import { render } from "@testing-library/react"

import {
  BrightnessOverlay,
  clampBrightness,
  getBrightnessDim,
} from "@/features/theme/components/brightness"

describe("BrightnessOverlay", () => {
  it("clamps brightness between 0 and 100 percent", () => {
    expect(clampBrightness(-20)).toBe(0)
    expect(clampBrightness(62)).toBe(62)
    expect(clampBrightness(150)).toBe(100)
  })

  it("dims more as brightness decreases", () => {
    expect(getBrightnessDim(100)).toBe(0)
    expect(getBrightnessDim(80)).toBeGreaterThan(0)
    expect(getBrightnessDim(20)).toBeGreaterThan(getBrightnessDim(80))
  })

  it("renders nothing at full brightness including the default prop", () => {
    const explicit = render(<BrightnessOverlay brightness={100} />)
    expect(explicit.container).toBeEmptyDOMElement()

    const defaulted = render(<BrightnessOverlay />)
    expect(defaulted.container).toBeEmptyDOMElement()
  })

  it("renders a non-interactive dim layer", () => {
    const { container } = render(<BrightnessOverlay brightness={50} />)
    const overlay = container.querySelector('[data-slot="brightness"]')

    expect(overlay).not.toBeNull()
    expect(overlay).toHaveAttribute("aria-hidden", "true")
    expect(overlay).toHaveClass("pointer-events-none")
    expect(overlay).toHaveClass("z-[210]")
  })
})
