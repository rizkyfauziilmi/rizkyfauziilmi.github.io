import { create } from "zustand"

export type ToggleKey =
  "wifi" | "bluetooth" | "airplane" | "nightLight" | "caffeine"

export type ToggleState = Record<ToggleKey, boolean>

type SettingsStore = ToggleState & {
  volume: number
  brightness: number
  toggle: (key: ToggleKey) => void
  setVolume: (volume: number) => void
  setBrightness: (brightness: number) => void
}

export const useSettingsStore = create<SettingsStore>()((set) => ({
  wifi: true,
  bluetooth: false,
  airplane: false,
  nightLight: false,
  caffeine: false,
  volume: 66,
  brightness: 62,
  toggle: (key) => set((state) => ({ [key]: !state[key] })),
  setVolume: (volume) => set({ volume }),
  setBrightness: (brightness) => set({ brightness }),
}))
