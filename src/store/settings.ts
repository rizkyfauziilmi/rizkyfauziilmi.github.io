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
import {
  DEFAULT_OSD_EVENTS,
  normalizeOsdEvents,
  type OsdEventKey,
  type OsdEventVisibility,
} from "@/lib/system/osd"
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

/** First weekday column in date pickers: 0 = Sunday, 1 = Monday. */
export type WeekStartsOn = 0 | 1

/** Preferred presentation for Pocket Arcade: native full screen or windowed overlay. */
export type ArcadeDisplayMode = "windowed" | "fullscreen"

export const DEFAULT_EVENT_START_TIME = "09:00"
export const DEFAULT_EVENT_END_TIME = "10:00"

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
  weekStartsOn: WeekStartsOn
  showEventIndicators: boolean
  defaultEventTimed: boolean
  defaultEventStartTime: string
  defaultEventEndTime: string
  osdEnabled: boolean
  osdEvents: OsdEventVisibility
  arcadeDisplayMode: ArcadeDisplayMode
  arcadeAnimations: boolean
}

type SettingsStore = SettingsData & {
  nightLightSyncRevision: number
  toggle: (key: ToggleKey) => void
  connectWifi: (id: string, password?: string) => Promise<boolean>
  disconnectWifi: () => void
  turnOffWifi: () => void
  setWifiAutoConnect: (enabled: boolean) => void
  setVolume: (volume: number) => void
  setBrightness: (brightness: number) => void
  setNightLight: (enabled: boolean) => void
  syncNightLight: (enabled: boolean) => void
  setNightLightStrength: (strength: number) => void
  setNightLightTemperature: (temperature: number) => void
  setNightLightSchedule: (schedule: NightLightSchedule) => void
  setNightLightScheduleStart: (start: string) => void
  setNightLightScheduleEnd: (end: string) => void
  setSolarLocation: (location: SolarCoordinates | null) => void
  setAutoLockMinutes: (minutes: AutoLockMinutes) => void
  setFingerprintEnrollment: (credentialId: string | null) => void
  setWeekStartsOn: (weekStartsOn: WeekStartsOn) => void
  setShowEventIndicators: (enabled: boolean) => void
  setDefaultEventTimed: (timed: boolean) => void
  setDefaultEventTimes: (start: string, end: string) => void
  setOsdEnabled: (enabled: boolean) => void
  setOsdEventEnabled: (key: OsdEventKey, enabled: boolean) => void
  setArcadeDisplayMode: (mode: ArcadeDisplayMode) => void
  setArcadeAnimations: (enabled: boolean) => void
}

type LegacySettingsData = Partial<SettingsData> & {
  nightLightLocation?: SolarCoordinates | null
}

const INITIAL_SETTINGS_DATA: SettingsData = {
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
  weekStartsOn: 1,
  showEventIndicators: true,
  defaultEventTimed: false,
  defaultEventStartTime: DEFAULT_EVENT_START_TIME,
  defaultEventEndTime: DEFAULT_EVENT_END_TIME,
  osdEnabled: true,
  osdEvents: DEFAULT_OSD_EVENTS,
  arcadeDisplayMode: "fullscreen",
  arcadeAnimations: true,
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

function normalizeBoolean(value: unknown, fallback: boolean) {
  return typeof value === "boolean" ? value : fallback
}

function normalizeNetworkId(value: unknown, fallback: string | null) {
  if (value === undefined) return fallback
  if (typeof value !== "string") return null
  return getWifiNetwork(value)?.id ?? null
}

function normalizePercent(value: unknown, fallback: number) {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback
  return Math.round(Math.min(100, Math.max(0, value)))
}

function normalizeUnlockedWifiIds(value: unknown, fallback: string[]) {
  if (!Array.isArray(value)) return fallback
  const ids = new Set<string>()
  for (const id of value) {
    if (typeof id === "string" && getWifiNetwork(id)) ids.add(id)
  }
  return [...ids]
}

function normalizeNightLightSchedule(
  value: unknown,
  fallback: NightLightSchedule
): NightLightSchedule {
  return value === "manual" ||
    value === "sunset-to-sunrise" ||
    value === "custom"
    ? value
    : fallback
}

function normalizeClockTime(value: unknown, fallback: string) {
  return typeof value === "string" && parseClockTime(value) !== null
    ? value
    : fallback
}

function normalizeSolarLocation(
  value: unknown,
  fallback: SolarCoordinates | null
): SolarCoordinates | null {
  if (value === undefined) return fallback
  if (!isRecord(value)) return null
  const { latitude, longitude } = value as Partial<SolarCoordinates>
  if (
    typeof latitude !== "number" ||
    typeof longitude !== "number" ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  ) {
    return null
  }
  return { latitude, longitude }
}

function areEventDefaultTimesValid(start: unknown, end: unknown): boolean {
  if (typeof start !== "string" || typeof end !== "string") return false
  const startMinutes = parseClockTime(start)
  const endMinutes = parseClockTime(end)
  return (
    startMinutes !== null && endMinutes !== null && endMinutes > startMinutes
  )
}

function normalizeSettingsData(persistedState: unknown): SettingsData {
  const persisted = isRecord(persistedState)
    ? (persistedState as Partial<Record<keyof SettingsData, unknown>>)
    : {}
  const current = INITIAL_SETTINGS_DATA
  const fingerprintCredentialId =
    typeof persisted.fingerprintCredentialId === "string" &&
    persisted.fingerprintCredentialId.length > 0
      ? persisted.fingerprintCredentialId
      : null
  return {
    wifi: normalizeBoolean(persisted.wifi, current.wifi),
    bluetooth: normalizeBoolean(persisted.bluetooth, current.bluetooth),
    airplane: normalizeBoolean(persisted.airplane, current.airplane),
    nightLight: normalizeBoolean(persisted.nightLight, current.nightLight),
    caffeine: normalizeBoolean(persisted.caffeine, current.caffeine),
    wifiNetworkId: normalizeNetworkId(
      persisted.wifiNetworkId,
      current.wifiNetworkId
    ),
    unlockedWifiIds: normalizeUnlockedWifiIds(
      persisted.unlockedWifiIds,
      current.unlockedWifiIds
    ),
    wifiAutoConnect: normalizeBoolean(
      persisted.wifiAutoConnect,
      current.wifiAutoConnect
    ),
    lastWifiNetworkId: normalizeNetworkId(
      persisted.lastWifiNetworkId,
      current.lastWifiNetworkId
    ),
    volume: normalizePercent(persisted.volume, current.volume),
    brightness: normalizePercent(persisted.brightness, current.brightness),
    nightLightStrength:
      typeof persisted.nightLightStrength === "number"
        ? clampNightLightStrength(persisted.nightLightStrength)
        : current.nightLightStrength,
    nightLightTemperature:
      typeof persisted.nightLightTemperature === "number"
        ? clampNightLightTemperature(persisted.nightLightTemperature)
        : current.nightLightTemperature,
    nightLightSchedule: normalizeNightLightSchedule(
      persisted.nightLightSchedule,
      current.nightLightSchedule
    ),
    nightLightScheduleStart: normalizeClockTime(
      persisted.nightLightScheduleStart,
      current.nightLightScheduleStart
    ),
    nightLightScheduleEnd: normalizeClockTime(
      persisted.nightLightScheduleEnd,
      current.nightLightScheduleEnd
    ),
    solarLocation: normalizeSolarLocation(
      persisted.solarLocation,
      current.solarLocation
    ),
    autoLockMinutes: normalizeAutoLockMinutes(persisted.autoLockMinutes),
    fingerprintEnabled: fingerprintCredentialId !== null,
    fingerprintCredentialId,
    weekStartsOn:
      persisted.weekStartsOn === 0 || persisted.weekStartsOn === 1
        ? persisted.weekStartsOn
        : current.weekStartsOn,
    showEventIndicators: normalizeBoolean(
      persisted.showEventIndicators,
      current.showEventIndicators
    ),
    defaultEventTimed: normalizeBoolean(
      persisted.defaultEventTimed,
      current.defaultEventTimed
    ),
    ...(areEventDefaultTimesValid(
      persisted.defaultEventStartTime,
      persisted.defaultEventEndTime
    )
      ? {
          defaultEventStartTime: persisted.defaultEventStartTime as string,
          defaultEventEndTime: persisted.defaultEventEndTime as string,
        }
      : {
          defaultEventStartTime: current.defaultEventStartTime,
          defaultEventEndTime: current.defaultEventEndTime,
        }),
    osdEnabled: normalizeBoolean(persisted.osdEnabled, current.osdEnabled),
    osdEvents: normalizeOsdEvents(persisted.osdEvents),
    arcadeDisplayMode:
      persisted.arcadeDisplayMode === "windowed" ? "windowed" : "fullscreen",
    arcadeAnimations: normalizeBoolean(
      persisted.arcadeAnimations,
      current.arcadeAnimations
    ),
  }
}

function migrateSettings(persistedState: unknown): SettingsData {
  if (!isRecord(persistedState)) {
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
      ...INITIAL_SETTINGS_DATA,
      nightLightSyncRevision: 0,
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
      syncNightLight: (nightLight) =>
        set((state) => ({
          nightLight,
          nightLightSyncRevision: state.nightLightSyncRevision + 1,
        })),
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
      setWeekStartsOn: (weekStartsOn) =>
        set({ weekStartsOn: weekStartsOn === 0 ? 0 : 1 }),
      setShowEventIndicators: (showEventIndicators) =>
        set({ showEventIndicators }),
      setDefaultEventTimed: (defaultEventTimed) => set({ defaultEventTimed }),
      setDefaultEventTimes: (start, end) => {
        if (!areEventDefaultTimesValid(start, end)) return
        set({ defaultEventStartTime: start, defaultEventEndTime: end })
      },
      setOsdEnabled: (osdEnabled) => set({ osdEnabled }),
      setOsdEventEnabled: (key, enabled) =>
        set((state) => ({
          osdEvents: { ...state.osdEvents, [key]: enabled },
        })),
      setArcadeDisplayMode: (arcadeDisplayMode) =>
        set({
          arcadeDisplayMode:
            arcadeDisplayMode === "windowed" ? "windowed" : "fullscreen",
        }),
      setArcadeAnimations: (arcadeAnimations) => set({ arcadeAnimations }),
    }),
    {
      name: "settings",
      version: 2,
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
        weekStartsOn,
        showEventIndicators,
        defaultEventTimed,
        defaultEventStartTime,
        defaultEventEndTime,
        osdEnabled,
        osdEvents,
        arcadeDisplayMode,
        arcadeAnimations,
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
        weekStartsOn,
        showEventIndicators,
        defaultEventTimed,
        defaultEventStartTime,
        defaultEventEndTime,
        osdEnabled,
        osdEvents,
        arcadeDisplayMode,
        arcadeAnimations,
      }),
      merge: (persistedState, currentState): SettingsStore => ({
        ...currentState,
        ...normalizeSettingsData(persistedState),
      }),
    }
  )
)
