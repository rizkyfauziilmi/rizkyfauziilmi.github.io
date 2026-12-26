import { create } from "zustand"
import { persist } from "zustand/middleware"

import {
  DEFAULT_NIGHT_LIGHT_END,
  DEFAULT_NIGHT_LIGHT_START,
  DEFAULT_NIGHT_LIGHT_STRENGTH,
  DEFAULT_NIGHT_LIGHT_TEMPERATURE,
  clampNightLightStrength,
  clampNightLightTemperature,
  parseClockTime,
  type NightLightLocation,
  type NightLightSchedule,
} from "@/lib/system/night-light"
import {
  DEFAULT_WIFI_NETWORK_ID,
  WIFI_NETWORKS,
  canConnectWifi,
  getWifiNetwork,
} from "@/lib/system/network"
import { createPersistStorage } from "@/store/storage"

/** Toggle keys exposed by the control center and terminal shortcuts. */
export type ToggleKey =
  "wifi" | "bluetooth" | "airplane" | "nightLight" | "caffeine"

export type ToggleState = Record<ToggleKey, boolean>

/** Persisted device preferences; unlocked Wi-Fi ids store no passwords. */
export type SettingsData = ToggleState & {
  wifiNetworkId: string | null
  unlockedWifiIds: string[]
  wifiAutoConnect: boolean
  lastWifiNetworkId: string | null
  volume: number
  brightness: number
  nightLightStrength: number
  nightLightTemperature: number
  nightLightSchedule: NightLightSchedule
  nightLightScheduleStart: string
  nightLightScheduleEnd: string
  nightLightLocation: NightLightLocation | null
  fingerprintEnabled: boolean
}

type SettingsStore = SettingsData & {
  toggle: (key: ToggleKey) => void
  connectWifi: (id: string) => void
  disconnectWifi: () => void
  setWifiAutoConnect: (enabled: boolean) => void
  setVolume: (volume: number) => void
  setBrightness: (brightness: number) => void
  setNightLight: (enabled: boolean) => void
  setNightLightStrength: (strength: number) => void
  setNightLightTemperature: (temperature: number) => void
  setNightLightSchedule: (schedule: NightLightSchedule) => void
  setNightLightScheduleStart: (start: string) => void
  setNightLightScheduleEnd: (end: string) => void
  setNightLightLocation: (location: NightLightLocation | null) => void
  setFingerprintEnabled: (enabled: boolean) => void
}

function getAutoConnectNetworkId(
  state: Pick<SettingsData, "lastWifiNetworkId" | "unlockedWifiIds">
) {
  const last = getWifiNetwork(state.lastWifiNetworkId)
  if (last && canConnectWifi(last, state.unlockedWifiIds)) return last.id
  return (
    WIFI_NETWORKS.find((network) =>
      canConnectWifi(network, state.unlockedWifiIds)
    )?.id ?? null
  )
}

/**
 * Persists desktop toggles and device preferences across lock/logout/shutdown.
 * Toggling airplane mode clears Wi-Fi/Bluetooth and leaves them off when disabled.
 */
export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      wifi: true,
      bluetooth: false,
      airplane: false,
      nightLight: false,
      caffeine: false,
      wifiNetworkId: DEFAULT_WIFI_NETWORK_ID,
      unlockedWifiIds: [],
      wifiAutoConnect: false,
      lastWifiNetworkId: null,
      volume: 66,
      brightness: 100,
      nightLightStrength: DEFAULT_NIGHT_LIGHT_STRENGTH,
      nightLightTemperature: DEFAULT_NIGHT_LIGHT_TEMPERATURE,
      nightLightSchedule: "manual",
      nightLightScheduleStart: DEFAULT_NIGHT_LIGHT_START,
      nightLightScheduleEnd: DEFAULT_NIGHT_LIGHT_END,
      nightLightLocation: null,
      fingerprintEnabled: false,
      toggle: (key) =>
        set((state) => {
          const enabled = !state[key]
          if (key === "airplane") {
            return enabled
              ? {
                  airplane: true,
                  wifi: false,
                  bluetooth: false,
                  wifiNetworkId: null,
                }
              : { airplane: false }
          }
          if (key === "wifi") {
            return {
              wifi: enabled,
              wifiNetworkId:
                enabled && state.wifiAutoConnect
                  ? getAutoConnectNetworkId(state)
                  : null,
            }
          }
          if (key === "bluetooth") return { bluetooth: enabled }
          return { [key]: enabled }
        }),
      connectWifi: (id) =>
        set((state) => {
          const network = getWifiNetwork(id)
          if (!network) return state
          const unlockedWifiIds =
            network.passwordHash && !state.unlockedWifiIds.includes(id)
              ? [...state.unlockedWifiIds, id]
              : state.unlockedWifiIds
          return {
            wifi: true,
            wifiNetworkId: id,
            lastWifiNetworkId: id,
            unlockedWifiIds,
          }
        }),
      disconnectWifi: () => set({ wifiNetworkId: null }),
      setWifiAutoConnect: (wifiAutoConnect) => set({ wifiAutoConnect }),
      setVolume: (volume) => set({ volume }),
      setBrightness: (brightness) => set({ brightness }),
      setNightLight: (nightLight) => set({ nightLight }),
      setNightLightStrength: (strength) =>
        set({ nightLightStrength: clampNightLightStrength(strength) }),
      setNightLightTemperature: (temperature) =>
        set({
          nightLightTemperature: clampNightLightTemperature(temperature),
        }),
      setNightLightSchedule: (nightLightSchedule) =>
        set({ nightLightSchedule }),
      setNightLightScheduleStart: (start) => {
        if (parseClockTime(start) === null) return
        set({ nightLightScheduleStart: start })
      },
      setNightLightScheduleEnd: (end) => {
        if (parseClockTime(end) === null) return
        set({ nightLightScheduleEnd: end })
      },
      setNightLightLocation: (nightLightLocation) =>
        set({ nightLightLocation }),
      setFingerprintEnabled: (fingerprintEnabled) =>
        set({ fingerprintEnabled }),
    }),
    {
      name: "settings",
      storage: createPersistStorage<SettingsData>(),
      partialize: ({
        wifi,
        bluetooth,
        airplane,
        nightLight,
        caffeine,
        wifiNetworkId,
        unlockedWifiIds,
        wifiAutoConnect,
        lastWifiNetworkId,
        volume,
        brightness,
        nightLightStrength,
        nightLightTemperature,
        nightLightSchedule,
        nightLightScheduleStart,
        nightLightScheduleEnd,
        nightLightLocation,
        fingerprintEnabled,
      }): SettingsData => ({
        wifi,
        bluetooth,
        airplane,
        nightLight,
        caffeine,
        wifiNetworkId,
        unlockedWifiIds,
        wifiAutoConnect,
        lastWifiNetworkId,
        volume,
        brightness,
        nightLightStrength,
        nightLightTemperature,
        nightLightSchedule,
        nightLightScheduleStart,
        nightLightScheduleEnd,
        nightLightLocation,
        fingerprintEnabled,
      }),
    }
  )
)
