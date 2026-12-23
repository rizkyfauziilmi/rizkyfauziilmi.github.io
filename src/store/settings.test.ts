import { beforeEach, describe, expect, it } from "vitest"

import { useSettingsStore } from "@/store/settings"

describe("useSettingsStore", () => {
  beforeEach(() => {
    useSettingsStore.setState({
      wifi: true,
      bluetooth: false,
      airplane: false,
      nightLight: false,
      caffeine: false,
      volume: 66,
      brightness: 62,
      fingerprintEnabled: false,
    })
  })

  it("toggles a setting without touching unrelated settings", () => {
    useSettingsStore.setState({ bluetooth: true })
    useSettingsStore.getState().toggle("airplane")

    expect(useSettingsStore.getState().airplane).toBe(true)
    expect(useSettingsStore.getState().caffeine).toBe(false)

    useSettingsStore.getState().toggle("airplane")

    expect(useSettingsStore.getState().airplane).toBe(false)
    expect(useSettingsStore.getState().bluetooth).toBe(false)
  })

  it("turns off wifi and bluetooth when airplane mode is enabled without restoring them", () => {
    useSettingsStore.setState({
      wifi: true,
      bluetooth: true,
      airplane: false,
    })

    useSettingsStore.getState().toggle("airplane")
    expect(useSettingsStore.getState()).toMatchObject({
      airplane: true,
      wifi: false,
      bluetooth: false,
    })

    useSettingsStore.getState().toggle("airplane")
    expect(useSettingsStore.getState()).toMatchObject({
      airplane: false,
      wifi: false,
      bluetooth: false,
    })
  })

  it("allows toggling wifi or bluetooth while airplane mode stays on", () => {
    useSettingsStore.setState({
      wifi: false,
      bluetooth: false,
      airplane: true,
    })

    useSettingsStore.getState().toggle("wifi")
    expect(useSettingsStore.getState()).toMatchObject({
      airplane: true,
      wifi: true,
      bluetooth: false,
    })

    useSettingsStore.getState().toggle("wifi")
    useSettingsStore.getState().toggle("bluetooth")
    expect(useSettingsStore.getState()).toMatchObject({
      airplane: true,
      wifi: false,
      bluetooth: true,
    })
  })

  it("sets volume and brightness", () => {
    useSettingsStore.getState().setVolume(0)
    useSettingsStore.getState().setBrightness(100)

    expect(useSettingsStore.getState().volume).toBe(0)
    expect(useSettingsStore.getState().brightness).toBe(100)
  })

  it("defaults fingerprint to disabled and persists it", () => {
    expect(useSettingsStore.getInitialState().fingerprintEnabled).toBe(false)

    useSettingsStore.getState().setFingerprintEnabled(true)

    const partialize = useSettingsStore.persist.getOptions().partialize

    expect(partialize?.(useSettingsStore.getState())).toMatchObject({
      fingerprintEnabled: true,
    })
  })

  it("persists only settings data", () => {
    const partialize = useSettingsStore.persist.getOptions().partialize

    expect(partialize?.(useSettingsStore.getState())).toEqual({
      wifi: true,
      bluetooth: false,
      airplane: false,
      nightLight: false,
      caffeine: false,
      volume: 66,
      brightness: 62,
      fingerprintEnabled: false,
    })
  })
})
