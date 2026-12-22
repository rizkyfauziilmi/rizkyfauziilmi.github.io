import { beforeEach, describe, expect, it } from "vitest"

import { useQuickSettingsStore } from "@/store/quick-settings"

describe("useQuickSettingsStore", () => {
  beforeEach(() => {
    useQuickSettingsStore.setState({
      wifi: true,
      bluetooth: false,
      airplane: false,
      nightLight: false,
      caffeine: false,
    })
  })

  it("toggles a setting without touching others", () => {
    useQuickSettingsStore.getState().toggle("airplane")

    expect(useQuickSettingsStore.getState().airplane).toBe(true)
    expect(useQuickSettingsStore.getState().wifi).toBe(true)

    useQuickSettingsStore.getState().toggle("airplane")

    expect(useQuickSettingsStore.getState().airplane).toBe(false)
  })
})
