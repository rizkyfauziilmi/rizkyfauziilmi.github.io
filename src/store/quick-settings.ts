import { create } from "zustand"

export type QuickSettingKey =
  "wifi" | "bluetooth" | "airplane" | "nightLight" | "caffeine"

export type QuickSettingState = Record<QuickSettingKey, boolean>

export const useQuickSettingsStore = create<
  QuickSettingState & { toggle: (key: QuickSettingKey) => void }
>()((set) => ({
  wifi: true,
  bluetooth: false,
  airplane: false,
  nightLight: false,
  caffeine: false,
  toggle: (key) => set((state) => ({ [key]: !state[key] })),
}))
