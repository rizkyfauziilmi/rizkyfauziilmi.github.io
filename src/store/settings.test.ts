// @vitest-environment jsdom
import type { AutoLockMinutes } from "@/lib/session/session"
import { DEFAULT_WIFI_NETWORK_ID } from "@/lib/system/network"
import { DEFAULT_OSD_EVENTS } from "@/lib/system/osd"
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

  it("normalizes persisted device settings and rejects corrupt values", async () => {
    window.localStorage.setItem(
      "settings",
      JSON.stringify({
        state: {
          wifi: "yes",
          bluetooth: true,
          airplane: 0,
          nightLight: true,
          caffeine: "no",
          wifiNetworkId: "unknown-network",
          unlockedWifiIds: ["quiz-master", "quiz-master", "unknown", 42],
          wifiAutoConnect: "yes",
          lastWifiNetworkId: 42,
          volume: "loud",
          brightness: null,
          nightLightStrength: "bright",
          nightLightTemperature: "warm",
          nightLightSchedule: "bogus",
          nightLightScheduleStart: "25:00",
          nightLightScheduleEnd: "05:30",
          solarLocation: { latitude: 200, longitude: 10 },
          arcadeDisplayMode: "bogus",
          arcadeAnimations: "yes",
        },
        version: 1,
      })
    )
    await useSettingsStore.persist.rehydrate()
    expect(useSettingsStore.getState()).toMatchObject({
      wifi: true,
      bluetooth: true,
      airplane: false,
      nightLight: true,
      caffeine: false,
      wifiNetworkId: null,
      unlockedWifiIds: ["quiz-master"],
      wifiAutoConnect: false,
      lastWifiNetworkId: null,
      volume: 66,
      brightness: 100,
      nightLightStrength: 80,
      nightLightTemperature: 3500,
      nightLightSchedule: "manual",
      nightLightScheduleStart: "19:00",
      nightLightScheduleEnd: "05:30",
      solarLocation: null,
    })

    window.localStorage.setItem(
      "settings",
      JSON.stringify({
        state: {
          wifiNetworkId: "quiz-master",
          unlockedWifiIds: "not-an-array",
          lastWifiNetworkId: "kyranet",
          volume: 250.6,
          brightness: -5,
          nightLightStrength: 999,
          nightLightTemperature: 9999,
          nightLightSchedule: "custom",
          nightLightScheduleStart: "21:30",
          nightLightScheduleEnd: "05:45",
          solarLocation: { latitude: 1.5, longitude: 2.5 },
        },
        version: 1,
      })
    )
    await useSettingsStore.persist.rehydrate()
    expect(useSettingsStore.getState()).toMatchObject({
      wifiNetworkId: "quiz-master",
      unlockedWifiIds: [],
      lastWifiNetworkId: "kyranet",
      volume: 100,
      brightness: 0,
      nightLightStrength: 100,
      nightLightTemperature: 6500,
      nightLightSchedule: "custom",
      nightLightScheduleStart: "21:30",
      nightLightScheduleEnd: "05:45",
      solarLocation: { latitude: 1.5, longitude: 2.5 },
    })

    window.localStorage.setItem(
      "settings",
      JSON.stringify({
        state: {
          nightLightSchedule: "sunset-to-sunrise",
          solarLocation: "bad",
        },
        version: 1,
      })
    )
    await useSettingsStore.persist.rehydrate()
    expect(useSettingsStore.getState()).toMatchObject({
      nightLightSchedule: "sunset-to-sunrise",
      solarLocation: null,
    })
  })

  it("updates and persists calendar display and new-event defaults", () => {
    expect(useSettingsStore.getInitialState()).toMatchObject({
      weekStartsOn: 1,
      showEventIndicators: true,
      defaultEventTimed: false,
      defaultEventStartTime: "09:00",
      defaultEventEndTime: "10:00",
    })

    useSettingsStore.getState().setWeekStartsOn(0)
    useSettingsStore.getState().setWeekStartsOn(1)
    useSettingsStore.getState().setWeekStartsOn(0)
    useSettingsStore.getState().setShowEventIndicators(false)
    useSettingsStore.getState().setDefaultEventTimed(true)
    useSettingsStore.getState().setDefaultEventTimes("13:30", "14:45")
    useSettingsStore.getState().setDefaultEventTimes("14:00", "13:00")
    useSettingsStore.getState().setDefaultEventTimes("bad", "15:00")
    expect(useSettingsStore.getState()).toMatchObject({
      weekStartsOn: 0,
      showEventIndicators: false,
      defaultEventTimed: true,
      defaultEventStartTime: "13:30",
      defaultEventEndTime: "14:45",
    })

    const partialize = useSettingsStore.persist.getOptions().partialize
    expect(partialize?.(useSettingsStore.getState())).toMatchObject({
      weekStartsOn: 0,
      showEventIndicators: false,
      defaultEventTimed: true,
      defaultEventStartTime: "13:30",
      defaultEventEndTime: "14:45",
    })
  })

  it("normalizes persisted calendar settings and rejects invalid defaults", async () => {
    window.localStorage.setItem(
      "settings",
      JSON.stringify({
        state: {
          weekStartsOn: 0,
          showEventIndicators: false,
          defaultEventTimed: true,
          defaultEventStartTime: "13:30",
          defaultEventEndTime: "14:45",
        },
        version: 1,
      })
    )
    await useSettingsStore.persist.rehydrate()
    expect(useSettingsStore.getState()).toMatchObject({
      weekStartsOn: 0,
      showEventIndicators: false,
      defaultEventTimed: true,
      defaultEventStartTime: "13:30",
      defaultEventEndTime: "14:45",
    })

    window.localStorage.setItem(
      "settings",
      JSON.stringify({
        state: {
          weekStartsOn: 3,
          showEventIndicators: "no",
          defaultEventTimed: "yes",
          defaultEventStartTime: "14:00",
          defaultEventEndTime: "13:00",
        },
        version: 1,
      })
    )
    await useSettingsStore.persist.rehydrate()
    expect(useSettingsStore.getState()).toMatchObject({
      weekStartsOn: 1,
      showEventIndicators: true,
      defaultEventTimed: false,
      defaultEventStartTime: "09:00",
      defaultEventEndTime: "10:00",
    })

    window.localStorage.setItem(
      "settings",
      JSON.stringify({
        state: {
          defaultEventStartTime: 9,
          defaultEventEndTime: "25:00",
        },
        version: 1,
      })
    )
    await useSettingsStore.persist.rehydrate()
    expect(useSettingsStore.getState()).toMatchObject({
      defaultEventStartTime: "09:00",
      defaultEventEndTime: "10:00",
    })
  })

  it("migrates the night-light location to the shared solar location", async () => {
    window.localStorage.setItem(
      "settings",
      JSON.stringify({
        state: {
          nightLightSchedule: "sunset-to-sunrise",
          nightLightLocation: { latitude: 1.5, longitude: 2.5 },
        },
        version: 0,
      })
    )
    await useSettingsStore.persist.rehydrate()
    expect(useSettingsStore.getState()).toMatchObject({
      nightLightSchedule: "sunset-to-sunrise",
      solarLocation: { latitude: 1.5, longitude: 2.5 },
    })

    window.localStorage.setItem(
      "settings",
      JSON.stringify({
        state: { solarLocation: { latitude: 3, longitude: 4 } },
        version: 1,
      })
    )
    await useSettingsStore.persist.rehydrate()
    expect(useSettingsStore.getState().solarLocation).toEqual({
      latitude: 3,
      longitude: 4,
    })
  })

  it("connects, switches, and disconnects Wi-Fi networks", async () => {
    await expect(
      useSettingsStore.getState().connectWifi(DEFAULT_WIFI_NETWORK_ID)
    ).resolves.toBe(true)
    expect(useSettingsStore.getState()).toMatchObject({
      wifi: true,
      wifiNetworkId: DEFAULT_WIFI_NETWORK_ID,
    })

    await expect(
      useSettingsStore.getState().connectWifi("unknown-network")
    ).resolves.toBe(false)
    expect(useSettingsStore.getState().wifiNetworkId).toBe(
      DEFAULT_WIFI_NETWORK_ID
    )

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

  it("connects a network while Wi-Fi is off", async () => {
    useSettingsStore.setState({ wifi: false, wifiNetworkId: null })
    await expect(
      useSettingsStore.getState().connectWifi(DEFAULT_WIFI_NETWORK_ID)
    ).resolves.toBe(true)
    expect(useSettingsStore.getState()).toMatchObject({
      wifi: true,
      wifiNetworkId: DEFAULT_WIFI_NETWORK_ID,
    })
  })

  it("verifies locked Wi-Fi passwords inside connectWifi and remembers unlocks", async () => {
    useSettingsStore.setState({ wifi: false, wifiNetworkId: null })

    await expect(
      useSettingsStore.getState().connectWifi("quiz-master")
    ).resolves.toBe(false)
    expect(useSettingsStore.getState().wifiNetworkId).toBeNull()

    await expect(
      useSettingsStore.getState().connectWifi("quiz-master", "wrong")
    ).resolves.toBe(false)
    expect(useSettingsStore.getState().unlockedWifiIds).toEqual([])

    await expect(
      useSettingsStore.getState().connectWifi("quiz-master", "mercury")
    ).resolves.toBe(true)
    expect(useSettingsStore.getState()).toMatchObject({
      wifi: true,
      wifiNetworkId: "quiz-master",
      unlockedWifiIds: ["quiz-master"],
    })

    useSettingsStore.getState().disconnectWifi()
    await expect(
      useSettingsStore.getState().connectWifi("quiz-master")
    ).resolves.toBe(true)
    expect(useSettingsStore.getState().wifiNetworkId).toBe("quiz-master")
  })

  it("turns off Wi-Fi and clears the active network", () => {
    useSettingsStore.getState().turnOffWifi()
    expect(useSettingsStore.getState()).toMatchObject({
      wifi: false,
      wifiNetworkId: null,
    })
  })

  it("does not auto-connect when Wi-Fi is toggled back on", async () => {
    await useSettingsStore.getState().connectWifi(DEFAULT_WIFI_NETWORK_ID)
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

  it("auto-connects to the last network when Wi-Fi turns on with auto-connect enabled", async () => {
    useSettingsStore.getState().setWifiAutoConnect(true)
    await useSettingsStore.getState().connectWifi("quiz-master", "mercury")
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

  it("remembers unlocked password networks across disconnects and toggles", async () => {
    await useSettingsStore.getState().connectWifi("quiz-master", "mercury")
    await useSettingsStore.getState().connectWifi("wifi-mantan", "move on")
    await useSettingsStore.getState().connectWifi("wifi-mantan")
    await useSettingsStore.getState().connectWifi(DEFAULT_WIFI_NETWORK_ID)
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

  it("defaults and persists OSD visibility preferences", async () => {
    expect(useSettingsStore.getInitialState()).toMatchObject({
      osdEnabled: true,
      osdEvents: DEFAULT_OSD_EVENTS,
    })
    expect(DEFAULT_OSD_EVENTS).toEqual({
      volume: true,
      musicVolume: true,
      brightness: true,
      media: true,
      wifi: true,
      bluetooth: true,
      airplane: true,
      nightLight: true,
      caffeine: true,
      theme: true,
      fingerprint: true,
    })

    useSettingsStore.getState().setOsdEventEnabled("wifi", false)
    useSettingsStore.getState().setOsdEventEnabled("theme", false)
    useSettingsStore.getState().setOsdEnabled(false)
    expect(useSettingsStore.getState()).toMatchObject({
      osdEnabled: false,
      osdEvents: { ...DEFAULT_OSD_EVENTS, wifi: false, theme: false },
    })

    const partialize = useSettingsStore.persist.getOptions().partialize
    expect(partialize?.(useSettingsStore.getState())).toMatchObject({
      osdEnabled: false,
      osdEvents: { ...DEFAULT_OSD_EVENTS, wifi: false, theme: false },
    })

    useSettingsStore.getState().setOsdEnabled(true)
    expect(useSettingsStore.getState()).toMatchObject({
      osdEnabled: true,
      osdEvents: { ...DEFAULT_OSD_EVENTS, wifi: false, theme: false },
    })

    const revision = useSettingsStore.getState().nightLightSyncRevision
    useSettingsStore.getState().syncNightLight(true)
    expect(useSettingsStore.getState()).toMatchObject({
      nightLight: true,
      nightLightSyncRevision: revision + 1,
    })
    expect(partialize?.(useSettingsStore.getState())).not.toHaveProperty(
      "nightLightSyncRevision"
    )

    window.localStorage.setItem(
      "settings",
      JSON.stringify({
        state: {
          osdEnabled: "no",
          osdEvents: { wifi: "yes", bluetooth: true, theme: false },
        },
        version: 1,
      })
    )
    await useSettingsStore.persist.rehydrate()
    expect(useSettingsStore.getState()).toMatchObject({
      osdEnabled: true,
      osdEvents: { ...DEFAULT_OSD_EVENTS, theme: false },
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
      solarLocation: null,
      autoLockMinutes: 15,
      fingerprintEnabled: false,
      fingerprintCredentialId: null,
      weekStartsOn: 1,
      showEventIndicators: true,
      defaultEventTimed: false,
      defaultEventStartTime: "09:00",
      defaultEventEndTime: "10:00",
      osdEnabled: true,
      osdEvents: DEFAULT_OSD_EVENTS,
      arcadeDisplayMode: "fullscreen",
      arcadeAnimations: true,
    })
  })

  it("persists arcade display mode and animation preferences", async () => {
    expect(useSettingsStore.getInitialState()).toMatchObject({
      arcadeDisplayMode: "fullscreen",
      arcadeAnimations: true,
    })

    useSettingsStore.getState().setArcadeDisplayMode("windowed")
    useSettingsStore.getState().setArcadeAnimations(false)
    expect(useSettingsStore.getState()).toMatchObject({
      arcadeDisplayMode: "windowed",
      arcadeAnimations: false,
    })

    useSettingsStore.getState().setArcadeDisplayMode("fullscreen")
    expect(useSettingsStore.getState().arcadeDisplayMode).toBe("fullscreen")

    window.localStorage.setItem(
      "settings",
      JSON.stringify({
        state: { arcadeDisplayMode: "windowed", arcadeAnimations: false },
        version: 1,
      })
    )
    await useSettingsStore.persist.rehydrate()
    expect(useSettingsStore.getState()).toMatchObject({
      arcadeDisplayMode: "windowed",
      arcadeAnimations: false,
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
      solarLocation: null,
    })

    const store = useSettingsStore.getState()
    store.setNightLight(true)
    store.setNightLightStrength(140)
    store.setNightLightTemperature(3640)
    store.setNightLightSchedule("custom")
    store.setNightLightScheduleStart("21:30")
    store.setNightLightScheduleEnd("05:45")
    store.setSolarLocation({ latitude: 1.5, longitude: 2.5 })

    expect(useSettingsStore.getState()).toMatchObject({
      nightLight: true,
      nightLightStrength: 100,
      nightLightTemperature: 3600,
      nightLightSchedule: "custom",
      nightLightScheduleStart: "21:30",
      nightLightScheduleEnd: "05:45",
      solarLocation: { latitude: 1.5, longitude: 2.5 },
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

    store.setSolarLocation(null)
    expect(useSettingsStore.getState().solarLocation).toBeNull()
  })
})
