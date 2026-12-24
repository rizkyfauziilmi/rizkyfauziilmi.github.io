// @vitest-environment jsdom
import { render } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { BatteryIcon } from "@/features/top-bar/components/status/battery-icon"

describe("BatteryIcon", () => {
  it("maps charge level and charging state to icons", () => {
    const getIcon = (level: number, charging: boolean) => {
      const { container, unmount } = render(
        <BatteryIcon battery={{ level, charging }} />
      )
      const icon = container.querySelector("svg")
      unmount()
      return icon
    }

    expect(getIcon(0.05, false)).toHaveClass("lucide-battery")
    expect(getIcon(0.2, false)).toHaveClass("lucide-battery-low")
    expect(getIcon(0.5, false)).toHaveClass("lucide-battery-medium")
    expect(getIcon(0.9, false)).toHaveClass("lucide-battery-full")
    expect(getIcon(0.5, true)).toHaveClass("lucide-battery-charging")
  })
})
