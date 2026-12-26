// @vitest-environment jsdom
import { render } from "@testing-library/react"

import {
  NightLight,
  NightLightOverlay,
} from "@/features/theme/components/night-light"
import { getNightLightColor } from "@/lib/system/night-light"
import { useSettingsStore } from "@/store/settings"

describe("NightLight", () => {
  it("renders nothing while night light is off", () => {
    const { container } = render(<NightLight />)

    expect(container).toBeEmptyDOMElement()
  })

  it("shows the overlay with persisted strength and temperature", () => {
    useSettingsStore.setState({
      nightLight: true,
      nightLightStrength: 40,
      nightLightTemperature: 2000,
    })
    const { container } = render(<NightLight />)
    const overlay = container.querySelector('[data-slot="night-light"]')

    expect(overlay).toBeInTheDocument()
    expect(overlay).toHaveStyle({ backgroundColor: getNightLightColor(2000) })
  })

  it("renders a non-interactive multiply overlay with neutral white at 6500 K", () => {
    const { container } = render(<NightLightOverlay temperature={6500} />)
    const overlay = container.querySelector('[data-slot="night-light"]')

    expect(overlay).not.toBeNull()
    expect(overlay).toHaveAttribute("aria-hidden", "true")
    expect(overlay).toHaveClass("pointer-events-none")
    expect(overlay).toHaveClass("mix-blend-multiply")
    expect(overlay).toHaveClass("z-[200]")
    expect(overlay).toHaveStyle({ backgroundColor: "rgb(255 255 255)" })
  })
})
