import { renderToString } from "react-dom/server"
import { describe, expect, it } from "vitest"

import {
  clampNightLightStrength,
  NightLight,
  NightLightOverlay,
} from "@/features/theme/components/night-light"

describe("NightLight", () => {
  it("renders nothing while night light is off", () => {
    expect(renderToString(<NightLight />)).toBe("")
  })

  it("clamps strength between 0 and 100 percent", () => {
    expect(clampNightLightStrength(-10)).toBe(0)
    expect(clampNightLightStrength(60)).toBe(60)
    expect(clampNightLightStrength(140)).toBe(100)
  })

  it("renders a non-interactive warm overlay above the desktop", () => {
    const html = renderToString(<NightLightOverlay />)

    expect(html).toContain('data-slot="night-light"')
    expect(html).toContain('aria-hidden="true"')
    expect(html).toContain("pointer-events-none")
    expect(html).toContain("mix-blend-multiply")
    expect(html).toContain("z-[200]")
  })
})
