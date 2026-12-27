import {
  DOCK_ICON_METRICS,
  DOCK_ICON_SIZES,
  DEFAULT_DOCK_PREFERENCES,
  isDockIconSize,
  normalizeDockPreferences,
} from "@/lib/window/dock-preferences"

describe("dock preferences", () => {
  it("exposes defaults and ordered icon size presets", () => {
    expect(DOCK_ICON_SIZES).toEqual(["small", "medium", "large"])
    expect(DEFAULT_DOCK_PREFERENCES).toEqual({
      autoHide: true,
      magnification: true,
      iconSize: "medium",
    })
    expect(DOCK_ICON_METRICS.small.baseWidth).toBeLessThan(
      DOCK_ICON_METRICS.medium.baseWidth
    )
    expect(DOCK_ICON_METRICS.medium.baseWidth).toBeLessThan(
      DOCK_ICON_METRICS.large.baseWidth
    )
    expect(DOCK_ICON_METRICS.small.maxWidth).toBeGreaterThan(
      DOCK_ICON_METRICS.small.baseWidth
    )
    expect(DOCK_ICON_METRICS.medium.maxWidth).toBeGreaterThan(
      DOCK_ICON_METRICS.medium.baseWidth
    )
    expect(DOCK_ICON_METRICS.large.maxWidth).toBeGreaterThan(
      DOCK_ICON_METRICS.large.baseWidth
    )
    for (const size of DOCK_ICON_SIZES) {
      const metrics = DOCK_ICON_METRICS[size]
      expect(metrics.separatorHeight + metrics.separatorGap).toBe(
        metrics.baseWidth
      )
    }
  })

  it("validates icon size values", () => {
    for (const size of DOCK_ICON_SIZES) {
      expect(isDockIconSize(size)).toBe(true)
    }
    expect(isDockIconSize("huge")).toBe(false)
    expect(isDockIconSize(null)).toBe(false)
    expect(isDockIconSize(3)).toBe(false)
  })

  it("normalizes partial, invalid, and non-object preferences", () => {
    expect(
      normalizeDockPreferences({
        autoHide: false,
        magnification: false,
        iconSize: "large",
      })
    ).toEqual({ autoHide: false, magnification: false, iconSize: "large" })

    expect(
      normalizeDockPreferences({
        autoHide: "no",
        magnification: 1,
        iconSize: "huge",
      })
    ).toEqual(DEFAULT_DOCK_PREFERENCES)

    expect(normalizeDockPreferences({ iconSize: "small" })).toEqual({
      autoHide: true,
      magnification: true,
      iconSize: "small",
    })

    expect(normalizeDockPreferences(null)).toEqual(DEFAULT_DOCK_PREFERENCES)
    expect(normalizeDockPreferences("corrupt")).toEqual(
      DEFAULT_DOCK_PREFERENCES
    )
    expect(normalizeDockPreferences(undefined)).toEqual(
      DEFAULT_DOCK_PREFERENCES
    )
  })
})
