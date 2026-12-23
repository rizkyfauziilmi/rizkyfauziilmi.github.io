import { create } from "zustand"
import { persist } from "zustand/middleware"

import { createPersistStorage } from "@/store/storage"

export type ToggleKey =
  "wifi" | "bluetooth" | "airplane" | "nightLight" | "caffeine"

export type ToggleState = Record<ToggleKey, boolean>

type SettingsData = ToggleState & {
  volume: number
  brightness: number
  fingerprintEnabled: boolean
}

type SettingsStore = SettingsData & {
  toggle: (key: ToggleKey) => void
  setVolume: (volume: number) => void
  setBrightness: (brightness: number) => void
  setFingerprintEnabled: (enabled: boolean) => void
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      wifi: true,
      bluetooth: false,
      airplane: false,
      nightLight: false,
      caffeine: false,
      volume: 66,
      brightness: 62,
      fingerprintEnabled: false,
      toggle: (key) =>
        set((state) => {
          const enabled = !state[key]
          if (key === "airplane") {
            return enabled
              ? { airplane: true, wifi: false, bluetooth: false }
              : { airplane: false }
          }
          if (key === "wifi") {
            return enabled ? { wifi: true, airplane: false } : { wifi: false }
          }
          if (key === "bluetooth") {
            return enabled
              ? { bluetooth: true, airplane: false }
              : { bluetooth: false }
          }
          return { [key]: enabled }
        }),
      setVolume: (volume) => set({ volume }),
      setBrightness: (brightness) => set({ brightness }),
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
        volume,
        brightness,
        fingerprintEnabled,
      }): SettingsData => ({
        wifi,
        bluetooth,
        airplane,
        nightLight,
        caffeine,
        volume,
        brightness,
        fingerprintEnabled,
      }),
    }
  )
)
