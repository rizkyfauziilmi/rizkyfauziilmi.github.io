import { renderToString } from "react-dom/server"
import { describe, expect, it } from "vitest"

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

  it("renders nothing at full brightness", () => {
    expect(renderToString(<BrightnessOverlay brightness={100} />)).toBe("")
  })

  it("renders a non-interactive dim layer", () => {
    const html = renderToString(<BrightnessOverlay brightness={50} />)

    expect(html).toContain('data-slot="brightness"')
    expect(html).toContain('aria-hidden="true"')
    expect(html).toContain("pointer-events-none")
    expect(html).toContain("z-[210]")
  })
})
