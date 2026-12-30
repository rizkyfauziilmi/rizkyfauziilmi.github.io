import {
  Bluetooth,
  BluetoothOff,
  Coffee,
  Fingerprint,
  MoonStar,
  Plane,
  Sun,
  SunMoon,
  Volume1,
  Volume2,
  VolumeX,
  Wifi,
  WifiLow,
  WifiOff,
} from "lucide-react"

import {
  getSettingOsdContent,
  getSettingOsdEvent,
} from "@/features/osd/components/setting-osd"
import { DEFAULT_OSD_EVENTS } from "@/lib/system/osd"
import type { SettingsData } from "@/store/settings"

const BASE: SettingsData = {
  wifi: true,
  wifiNetworkId: "kyranet",
  unlockedWifiIds: [],
  wifiAutoConnect: false,
  lastWifiNetworkId: null,
  bluetooth: false,
  airplane: false,
  nightLight: false,
  caffeine: false,
  volume: 66,
  brightness: 62,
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
}

describe("SettingOsd events", () => {
  it("reports the context of a toggled setting", () => {
    expect(getSettingOsdEvent(BASE, { ...BASE, nightLight: true })).toEqual({
      type: "nightLight",
      enabled: true,
    })
    expect(getSettingOsdEvent(BASE, { ...BASE, wifi: false })).toEqual({
      type: "wifi",
      enabled: false,
      networkName: "KyraNet",
      strength: 3,
    })
    expect(
      getSettingOsdEvent(BASE, { ...BASE, wifiNetworkId: "wifi-mantan" })
    ).toEqual({
      type: "wifi",
      enabled: true,
      networkName: "Wifi Mantan",
      strength: 1,
    })
    expect(getSettingOsdEvent(BASE, { ...BASE, wifiNetworkId: null })).toEqual({
      type: "wifi",
      enabled: false,
      networkName: "KyraNet",
      strength: 3,
    })
    expect(getSettingOsdEvent(BASE, { ...BASE, caffeine: true })).toEqual({
      type: "caffeine",
      enabled: true,
    })
    expect(getSettingOsdEvent(BASE, { ...BASE, volume: 20 })).toEqual({
      type: "volume",
      value: 20,
    })
    expect(getSettingOsdEvent(BASE, { ...BASE, brightness: 90 })).toEqual({
      type: "brightness",
      value: 90,
    })
  })

  it("reports Wi-Fi radio toggles without a connection", () => {
    const off = { ...BASE, wifi: false, wifiNetworkId: null }

    expect(getSettingOsdEvent(off, { ...off, wifi: true })).toEqual({
      type: "wifi",
      enabled: true,
    })
    expect(getSettingOsdContent({ type: "wifi", enabled: true })).toMatchObject(
      {
        Icon: Wifi,
        title: "Wi-Fi",
        detail: "Turned on",
      }
    )
  })

  it("reports only airplane mode when it changes wifi and bluetooth", () => {
    const previous = { ...BASE, wifi: true, bluetooth: true }
    const next = {
      ...previous,
      airplane: true,
      wifi: false,
      bluetooth: false,
    }

    expect(getSettingOsdEvent(previous, next)).toEqual({
      type: "airplane",
      enabled: true,
    })
  })

  it("renders contextual copy and icons", () => {
    expect(
      getSettingOsdContent({ type: "nightLight", enabled: true })
    ).toMatchObject({
      Icon: MoonStar,
      title: "Night light",
      detail: "Turned on",
    })
    expect(
      getSettingOsdContent({ type: "wifi", enabled: false })
    ).toMatchObject({
      Icon: WifiOff,
      title: "Wi-Fi",
      detail: "Turned off",
    })
    expect(
      getSettingOsdContent({
        type: "wifi",
        enabled: false,
        networkName: "KyraNet",
      })
    ).toMatchObject({
      Icon: WifiOff,
      title: "Wi-Fi",
      detail: "Disconnected from KyraNet",
    })
    expect(
      getSettingOsdContent({
        type: "wifi",
        enabled: true,
        networkName: "KyraNet",
        strength: 3,
      })
    ).toMatchObject({
      Icon: Wifi,
      title: "Wi-Fi",
      detail: "Connected to KyraNet",
    })
    expect(
      getSettingOsdContent({
        type: "wifi",
        enabled: true,
        networkName: "Wifi Mantan",
        strength: 1,
      })
    ).toMatchObject({
      Icon: WifiLow,
      title: "Wi-Fi",
      detail: "Connected to Wifi Mantan",
    })
    expect(getSettingOsdContent({ type: "airplane", enabled: true }).Icon).toBe(
      Plane
    )
    expect(getSettingOsdContent({ type: "caffeine", enabled: true }).Icon).toBe(
      Coffee
    )
    expect(
      getSettingOsdContent({ type: "brightness", value: 62 })
    ).toMatchObject({
      Icon: Sun,
      title: "Brightness",
      detail: "62%",
    })
  })

  it("reports bluetooth and fingerprint changes and maps remaining OSD content", () => {
    expect(getSettingOsdEvent(BASE, { ...BASE, bluetooth: true })).toEqual({
      type: "bluetooth",
      enabled: true,
    })
    expect(
      getSettingOsdEvent(BASE, { ...BASE, fingerprintEnabled: true })
    ).toEqual({ type: "fingerprint", enabled: true })

    expect(
      getSettingOsdContent({ type: "bluetooth", enabled: true })
    ).toMatchObject({
      Icon: Bluetooth,
      title: "Bluetooth",
      detail: "Turned on",
    })
    expect(
      getSettingOsdContent({ type: "bluetooth", enabled: false })
    ).toMatchObject({
      Icon: BluetoothOff,
      title: "Bluetooth",
      detail: "Turned off",
    })
    expect(
      getSettingOsdContent({ type: "fingerprint", enabled: true })
    ).toMatchObject({
      Icon: Fingerprint,
      title: "Fingerprint",
      detail: "Enabled",
    })
    expect(
      getSettingOsdContent({ type: "fingerprint", enabled: false })
    ).toMatchObject({ detail: "Disabled" })
    expect(
      getSettingOsdContent({ type: "theme", enabled: false })
    ).toMatchObject({
      Icon: SunMoon,
      title: "Dark mode",
      detail: "Turned off",
    })
    expect(getSettingOsdContent({ type: "volume", value: 0 })).toMatchObject({
      Icon: VolumeX,
      title: "System volume",
      detail: "0%",
    })
    expect(getSettingOsdContent({ type: "volume", value: 49.6 })).toMatchObject(
      { Icon: Volume1, detail: "50%" }
    )
    expect(getSettingOsdContent({ type: "volume", value: 50 })).toMatchObject({
      Icon: Volume2,
      detail: "50%",
    })
    expect(
      getSettingOsdContent({ type: "brightness", value: 33.2 })
    ).toMatchObject({ detail: "33%" })
    expect(getSettingOsdEvent(BASE, { ...BASE })).toBeNull()
    expect(
      getSettingOsdEvent(
        { ...BASE, wifi: false, wifiNetworkId: "kyranet" },
        { ...BASE, wifi: false, wifiNetworkId: "wifi-mantan" }
      )
    ).toBeNull()
  })
})
