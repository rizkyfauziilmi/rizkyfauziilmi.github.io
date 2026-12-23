import { renderToString } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { BatteryIcon } from "@/features/top-bar/components/status/battery-icon"

describe("BatteryIcon", () => {
  it("maps charge level and charging state to icons", () => {
    const render = (level: number, charging: boolean) =>
      renderToString(<BatteryIcon battery={{ level, charging }} />)

    expect(render(0.05, false)).toContain("lucide-battery")
    expect(render(0.2, false)).toContain("lucide-battery-low")
    expect(render(0.5, false)).toContain("lucide-battery-medium")
    expect(render(0.9, false)).toContain("lucide-battery-full")
    expect(render(0.5, true)).toContain("lucide-battery-charging")
  })
})
