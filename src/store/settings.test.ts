// @vitest-environment jsdom
import type { AutoLockMinutes } from "@/lib/session/session"
import { DEFAULT_WIFI_NETWORK_ID } from "@/lib/system/network"
import { useSettingsStore } from "@/store/settings"

describe("useSettingsStore", () => {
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

  it("defaults auto-lock and fingerprint, validates durations, and persists enrollment", () => {
    expect(useSettingsStore.getInitialState()).toMatchObject({
      autoLockMinutes: 15,
      fingerprintEnabled: false,
      fingerprintCredentialId: null,
    })

    useSettingsStore.getState().setAutoLockMinutes(30)
    useSettingsStore.getState().setAutoLockMinutes(10 as AutoLockMinutes)
    expect(useSettingsStore.getState().autoLockMinutes).toBe(15)

    useSettingsStore.getState().setAutoLockMinutes(60)
    useSettingsStore.getState().setFingerprintEnrollment("cred-1")
    expect(useSettingsStore.getState()).toMatchObject({
      fingerprintEnabled: true,
      fingerprintCredentialId: "cred-1",
    })

    const partialize = useSettingsStore.persist.getOptions().partialize

    expect(partialize?.(useSettingsStore.getState())).toMatchObject({
      autoLockMinutes: 60,
      fingerprintEnabled: true,
      fingerprintCredentialId: "cred-1",
    })

    useSettingsStore.getState().setFingerprintEnrollment(null)
    expect(useSettingsStore.getState()).toMatchObject({
      fingerprintEnabled: false,
      fingerprintCredentialId: null,
    })
  })

  it("normalizes persisted auto-lock and fingerprint state on rehydration", async () => {
    window.localStorage.setItem(
      "settings",
      JSON.stringify({
        state: {
          autoLockMinutes: 10,
          fingerprintEnabled: true,
          fingerprintCredentialId: null,
        },
        version: 0,
      })
    )
    await useSettingsStore.persist.rehydrate()
    expect(useSettingsStore.getState()).toMatchObject({
      autoLockMinutes: 15,
      fingerprintEnabled: false,
      fingerprintCredentialId: null,
    })

    window.localStorage.setItem(
      "settings",
      JSON.stringify({
        state: {
          autoLockMinutes: 30,
          fingerprintEnabled: false,
          fingerprintCredentialId: "cred-9",
        },
        version: 0,
      })
    )
    await useSettingsStore.persist.rehydrate()
    expect(useSettingsStore.getState()).toMatchObject({
      autoLockMinutes: 30,
      fingerprintEnabled: true,
      fingerprintCredentialId: "cred-9",
    })

    window.localStorage.setItem(
      "settings",
      JSON.stringify({
        state: {
          autoLockMinutes: 5,
          fingerprintEnabled: true,
          fingerprintCredentialId: "",
        },
        version: 0,
      })
    )
    await useSettingsStore.persist.rehydrate()
    expect(useSettingsStore.getState()).toMatchObject({
      autoLockMinutes: 5,
      fingerprintEnabled: false,
      fingerprintCredentialId: null,
    })

    window.localStorage.setItem(
      "settings",
      JSON.stringify({ state: "corrupt", version: 0 })
    )
    await useSettingsStore.persist.rehydrate()
    expect(useSettingsStore.getState()).toMatchObject({
      autoLockMinutes: 15,
      fingerprintEnabled: false,
      fingerprintCredentialId: null,
    })
  })

  it("connects, switches, and disconnects Wi-Fi networks", () => {
    useSettingsStore.getState().connectWifi("wifi-mantan")
    expect(useSettingsStore.getState()).toMatchObject({
      wifi: true,
      wifiNetworkId: "wifi-mantan",
    })

    useSettingsStore.getState().connectWifi("unknown-network")
    expect(useSettingsStore.getState().wifiNetworkId).toBe("wifi-mantan")

    useSettingsStore.getState().disconnectWifi()
    expect(useSettingsStore.getState()).toMatchObject({
      wifi: true,
      wifiNetworkId: null,
    })

    useSettingsStore.getState().toggle("wifi")
    expect(useSettingsStore.getState().wifi).toBe(false)
    useSettingsStore.getState().toggle("wifi")
    expect(useSettingsStore.getState()).toMatchObject({
      wifi: true,
      wifiNetworkId: null,
    })
  })

  it("connects a network while Wi-Fi is off", () => {
    useSettingsStore.setState({ wifi: false, wifiNetworkId: null })
    useSettingsStore.getState().connectWifi("quiz-master")
    expect(useSettingsStore.getState()).toMatchObject({
      wifi: true,
      wifiNetworkId: "quiz-master",
    })
  })

  it("does not auto-connect when Wi-Fi is toggled back on", () => {
    useSettingsStore.getState().connectWifi("quiz-master")
    useSettingsStore.getState().toggle("wifi")
    expect(useSettingsStore.getState()).toMatchObject({
      wifi: false,
      wifiNetworkId: null,
    })

    useSettingsStore.getState().toggle("wifi")
    expect(useSettingsStore.getState()).toMatchObject({
      wifi: true,
      wifiNetworkId: null,
    })
  })

  it("auto-connects to the last network when Wi-Fi turns on with auto-connect enabled", () => {
    useSettingsStore.getState().setWifiAutoConnect(true)
    useSettingsStore.getState().connectWifi("quiz-master")
    useSettingsStore.getState().toggle("wifi")
    expect(useSettingsStore.getState()).toMatchObject({
      wifi: false,
      wifiNetworkId: null,
      lastWifiNetworkId: "quiz-master",
    })

    useSettingsStore.getState().toggle("wifi")
    expect(useSettingsStore.getState()).toMatchObject({
      wifi: true,
      wifiNetworkId: "quiz-master",
    })
  })

  it("auto-connect falls back to an allowed network when the last one is locked", () => {
    useSettingsStore.setState({
      wifi: false,
      wifiNetworkId: null,
      wifiAutoConnect: true,
      lastWifiNetworkId: "wifi-mantan",
      unlockedWifiIds: [],
    })

    useSettingsStore.getState().toggle("wifi")
    expect(useSettingsStore.getState()).toMatchObject({
      wifi: true,
      wifiNetworkId: DEFAULT_WIFI_NETWORK_ID,
    })
  })

  it("remembers unlocked password networks across disconnects and toggles", () => {
    useSettingsStore.getState().connectWifi("quiz-master")
    useSettingsStore.getState().connectWifi("wifi-mantan")
    useSettingsStore.getState().connectWifi("wifi-mantan")
    useSettingsStore.getState().connectWifi(DEFAULT_WIFI_NETWORK_ID)
    expect(useSettingsStore.getState().unlockedWifiIds).toEqual([
      "quiz-master",
      "wifi-mantan",
    ])

    useSettingsStore.getState().disconnectWifi()
    useSettingsStore.getState().toggle("wifi")
    useSettingsStore.getState().toggle("wifi")
    expect(useSettingsStore.getState()).toMatchObject({
      wifi: true,
      wifiNetworkId: null,
      unlockedWifiIds: ["quiz-master", "wifi-mantan"],
    })
  })

  it("toggles night light and caffeine independently", () => {
    useSettingsStore.getState().toggle("nightLight")
    useSettingsStore.getState().toggle("caffeine")

    expect(useSettingsStore.getState()).toMatchObject({
      nightLight: true,
      caffeine: true,
    })

    useSettingsStore.getState().toggle("nightLight")
    useSettingsStore.getState().toggle("caffeine")

    expect(useSettingsStore.getState()).toMatchObject({
      nightLight: false,
      caffeine: false,
    })
  })

  it("persists only settings data", () => {
    const partialize = useSettingsStore.persist.getOptions().partialize

    expect(partialize?.(useSettingsStore.getState())).toEqual({
      wifi: true,
      wifiNetworkId: DEFAULT_WIFI_NETWORK_ID,
      unlockedWifiIds: [],
      wifiAutoConnect: false,
      lastWifiNetworkId: null,
      bluetooth: false,
      airplane: false,
      nightLight: false,
      caffeine: false,
      volume: 66,
      brightness: 100,
      nightLightStrength: 80,
      nightLightTemperature: 3500,
      nightLightSchedule: "manual",
      nightLightScheduleStart: "19:00",
      nightLightScheduleEnd: "06:00",
      nightLightLocation: null,
      autoLockMinutes: 15,
      fingerprintEnabled: false,
      fingerprintCredentialId: null,
    })
  })

  it("defaults brightness to full and supports night light settings", () => {
    expect(useSettingsStore.getInitialState()).toMatchObject({
      brightness: 100,
      nightLight: false,
      nightLightStrength: 80,
      nightLightTemperature: 3500,
      nightLightSchedule: "manual",
      nightLightScheduleStart: "19:00",
      nightLightScheduleEnd: "06:00",
      nightLightLocation: null,
    })

    const store = useSettingsStore.getState()
    store.setNightLight(true)
    store.setNightLightStrength(140)
    store.setNightLightTemperature(3640)
    store.setNightLightSchedule("custom")
    store.setNightLightScheduleStart("21:30")
    store.setNightLightScheduleEnd("05:45")
    store.setNightLightLocation({ latitude: 1.5, longitude: 2.5 })

    expect(useSettingsStore.getState()).toMatchObject({
      nightLight: true,
      nightLightStrength: 100,
      nightLightTemperature: 3600,
      nightLightSchedule: "custom",
      nightLightScheduleStart: "21:30",
      nightLightScheduleEnd: "05:45",
      nightLightLocation: { latitude: 1.5, longitude: 2.5 },
    })

    store.setNightLightStrength(-5)
    store.setNightLightTemperature(1000)
    expect(useSettingsStore.getState()).toMatchObject({
      nightLightStrength: 0,
      nightLightTemperature: 2000,
    })

    store.setNightLightStrength(Number.NaN)
    store.setNightLightTemperature(Number.POSITIVE_INFINITY)
    expect(useSettingsStore.getState()).toMatchObject({
      nightLightStrength: 80,
      nightLightTemperature: 3500,
    })

    store.setNightLightTemperature(9999)
    expect(useSettingsStore.getState().nightLightTemperature).toBe(6500)

    store.setNightLightScheduleStart("25:00")
    store.setNightLightScheduleEnd("nope")
    expect(useSettingsStore.getState()).toMatchObject({
      nightLightScheduleStart: "21:30",
      nightLightScheduleEnd: "05:45",
    })

    store.setNightLightLocation(null)
    expect(useSettingsStore.getState().nightLightLocation).toBeNull()
  })
})
