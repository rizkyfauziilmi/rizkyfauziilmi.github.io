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

  it("defaults fingerprint to disabled and persists it", () => {
    expect(useSettingsStore.getInitialState().fingerprintEnabled).toBe(false)

    useSettingsStore.getState().setFingerprintEnabled(true)

    const partialize = useSettingsStore.persist.getOptions().partialize

    expect(partialize?.(useSettingsStore.getState())).toMatchObject({
      fingerprintEnabled: true,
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
      brightness: 62,
      fingerprintEnabled: false,
    })
  })
})
