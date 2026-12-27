import { create } from "zustand"
import { persist } from "zustand/middleware"

import {
  DEFAULT_NIGHT_LIGHT_END,
  DEFAULT_NIGHT_LIGHT_START,
  DEFAULT_NIGHT_LIGHT_STRENGTH,
  DEFAULT_NIGHT_LIGHT_TEMPERATURE,
  clampNightLightStrength,
  clampNightLightTemperature,
  type NightLightSchedule,
} from "@/lib/system/night-light"
import { parseClockTime } from "@/lib/system/schedule"
import type { SolarCoordinates } from "@/lib/system/solar"
import {
  DEFAULT_WIFI_NETWORK_ID,
  WIFI_NETWORKS,
  canConnectWifi,
  getWifiNetwork,
  isWifiPassword,
} from "@/lib/system/network"
import {
  DEFAULT_AUTO_LOCK_MINUTES,
  normalizeAutoLockMinutes,
  type AutoLockMinutes,
} from "@/lib/session/session"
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
  solarLocation: SolarCoordinates | null
  autoLockMinutes: AutoLockMinutes
  fingerprintEnabled: boolean
  fingerprintCredentialId: string | null
}

type SettingsStore = SettingsData & {
  toggle: (key: ToggleKey) => void
  connectWifi: (id: string, password?: string) => Promise<boolean>
  disconnectWifi: () => void
  turnOffWifi: () => void
  setWifiAutoConnect: (enabled: boolean) => void
  setVolume: (volume: number) => void
  setBrightness: (brightness: number) => void
  setNightLight: (enabled: boolean) => void
  setNightLightStrength: (strength: number) => void
  setNightLightTemperature: (temperature: number) => void
  setNightLightSchedule: (schedule: NightLightSchedule) => void
  setNightLightScheduleStart: (start: string) => void
  setNightLightScheduleEnd: (end: string) => void
  setSolarLocation: (location: SolarCoordinates | null) => void
  setAutoLockMinutes: (minutes: AutoLockMinutes) => void
  setFingerprintEnrollment: (credentialId: string | null) => void
}

type LegacySettingsData = Partial<SettingsData> & {
  nightLightLocation?: SolarCoordinates | null
}

function migrateSettings(persistedState: unknown): SettingsData {
  if (typeof persistedState !== "object" || persistedState === null) {
    return {} as SettingsData
  }
  const { nightLightLocation, ...rest } = persistedState as LegacySettingsData &
    Record<string, unknown>
  if (nightLightLocation !== undefined && rest.solarLocation === undefined) {
    rest.solarLocation = nightLightLocation
  }
  return rest as SettingsData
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
    (set, get) => ({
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
      solarLocation: null,
      autoLockMinutes: DEFAULT_AUTO_LOCK_MINUTES,
      fingerprintEnabled: false,
      fingerprintCredentialId: null,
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
      connectWifi: async (id, password) => {
        const network = getWifiNetwork(id)
        if (!network) return false
        const state = get()
        const alreadyUnlocked = state.unlockedWifiIds.includes(id)
        if (network.passwordHash && !alreadyUnlocked) {
          if (password === undefined) return false
          const valid = await isWifiPassword(network, password)
          if (!valid) return false
        }
        set((current) => {
          const unlockedWifiIds =
            network.passwordHash && !current.unlockedWifiIds.includes(id)
              ? [...current.unlockedWifiIds, id]
              : current.unlockedWifiIds
          return {
            wifi: true,
            wifiNetworkId: id,
            lastWifiNetworkId: id,
            unlockedWifiIds,
          }
        })
        return true
      },
      disconnectWifi: () => set({ wifiNetworkId: null }),
      turnOffWifi: () => set({ wifi: false, wifiNetworkId: null }),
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
      setSolarLocation: (solarLocation) => set({ solarLocation }),
      setAutoLockMinutes: (autoLockMinutes) =>
        set({ autoLockMinutes: normalizeAutoLockMinutes(autoLockMinutes) }),
      setFingerprintEnrollment: (credentialId) =>
        set(
          credentialId
            ? {
                fingerprintCredentialId: credentialId,
                fingerprintEnabled: true,
              }
            : {
                fingerprintCredentialId: null,
                fingerprintEnabled: false,
              }
        ),
    }),
    {
      name: "settings",
      version: 1,
      storage: createPersistStorage<SettingsData>(),
      migrate: (persistedState) => migrateSettings(persistedState),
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
        solarLocation,
        autoLockMinutes,
        fingerprintEnabled,
        fingerprintCredentialId,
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
        solarLocation,
        autoLockMinutes,
        fingerprintEnabled,
        fingerprintCredentialId,
      }),
      merge: (persistedState, currentState): SettingsStore => {
        const persisted =
          typeof persistedState === "object" && persistedState !== null
            ? (persistedState as Partial<SettingsData>)
            : {}
        const fingerprintCredentialId =
          typeof persisted.fingerprintCredentialId === "string" &&
          persisted.fingerprintCredentialId.length > 0
            ? persisted.fingerprintCredentialId
            : null
        return {
          ...currentState,
          ...persisted,
          autoLockMinutes: normalizeAutoLockMinutes(persisted.autoLockMinutes),
          fingerprintCredentialId,
          fingerprintEnabled: fingerprintCredentialId !== null,
        }
      },
    }
  )
)
