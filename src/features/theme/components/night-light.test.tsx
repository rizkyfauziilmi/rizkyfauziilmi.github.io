// @vitest-environment jsdom
import { render } from "@testing-library/react"

import {
  clampNightLightStrength,
  NightLight,
  NightLightOverlay,
} from "@/features/theme/components/night-light"
import { useSettingsStore } from "@/store/settings"

describe("NightLight", () => {
  it("renders nothing while night light is off", () => {
    const { container } = render(<NightLight />)

    expect(container).toBeEmptyDOMElement()
  })

  it("shows the overlay when night light is enabled", () => {
    useSettingsStore.setState({ nightLight: true })
    const { container } = render(<NightLight strength={40} />)

    expect(
      container.querySelector('[data-slot="night-light"]')
    ).toBeInTheDocument()
  })

  it("clamps strength between 0 and 100 percent", () => {
    expect(clampNightLightStrength(-10)).toBe(0)
    expect(clampNightLightStrength(60)).toBe(60)
    expect(clampNightLightStrength(140)).toBe(100)
  })

  it("renders a non-interactive warm overlay above the desktop", () => {
    const { container } = render(<NightLightOverlay />)
    const overlay = container.querySelector('[data-slot="night-light"]')

    expect(overlay).not.toBeNull()
    expect(overlay).toHaveAttribute("aria-hidden", "true")
    expect(overlay).toHaveClass("pointer-events-none")
    expect(overlay).toHaveClass("mix-blend-multiply")
    expect(overlay).toHaveClass("z-[200]")
  })
})
