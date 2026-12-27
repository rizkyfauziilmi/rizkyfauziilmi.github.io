import { create } from "zustand"
import { persist } from "zustand/middleware"

import {
  DEFAULT_CLOCK_PREFERENCES,
  getManualOffset,
  normalizeClockPreferences,
  resolveClockNow,
  type ClockPreferences,
  type TimeFormat,
} from "@/lib/system/os-clock"
import { createPersistStorage } from "@/store/storage"

type ClockPreferenceUpdate = {
  timeFormat: TimeFormat
  clockMode: ClockPreferences["clockMode"]
  /** Required for manual mode; applied as a local target instant. */
  manualTarget?: Date
}

type ClockStore = ClockPreferences & {
  setTimeFormat: (timeFormat: TimeFormat) => void
  setAutomaticTime: () => void
  /** Applies a local target instant; returns false for invalid dates. */
  setManualTime: (target: Date) => boolean
  /** Atomically applies onboarding or other batched clock choices. */
  applyClockPreferences: (update: ClockPreferenceUpdate) => boolean
}

/**
 * Persists global OS clock preferences. Manual mode stores a constant offset
 * from the browser clock so the simulated time keeps advancing across reloads.
 */
export const useClockStore = create<ClockStore>()(
  persist(
    (set) => ({
      ...DEFAULT_CLOCK_PREFERENCES,
      setTimeFormat: (timeFormat) =>
        set((state) =>
          state.timeFormat === timeFormat ? state : { timeFormat }
        ),
      setAutomaticTime: () =>
        set((state) =>
          state.clockMode === "automatic" && state.manualOffsetMs === 0
            ? state
            : { clockMode: "automatic", manualOffsetMs: 0 }
        ),
      setManualTime: (target) => {
        const manualOffsetMs = getManualOffset(target)
        if (manualOffsetMs === null) return false
        set({ clockMode: "manual", manualOffsetMs })
        return true
      },
      applyClockPreferences: ({ timeFormat, clockMode, manualTarget }) => {
        if (clockMode === "automatic") {
          set({ timeFormat, clockMode: "automatic", manualOffsetMs: 0 })
          return true
        }
        if (!manualTarget) return false
        const manualOffsetMs = getManualOffset(manualTarget)
        if (manualOffsetMs === null) return false
        set({ timeFormat, clockMode: "manual", manualOffsetMs })
        return true
      },
    }),
    {
      name: "clock",
      version: 1,
      storage: createPersistStorage<ClockPreferences>(),
      partialize: ({
        timeFormat,
        clockMode,
        manualOffsetMs,
      }): ClockPreferences => ({
        timeFormat,
        clockMode,
        manualOffsetMs,
      }),
      merge: (persisted, current) => ({
        ...current,
        ...normalizeClockPreferences(persisted),
      }),
    }
  )
)

/** Reads the current OS wall-clock instant outside React. */
export function getClockNow(realNow = Date.now()) {
  return resolveClockNow(useClockStore.getState(), realNow)
}

/** Reads the active time format outside React. */
export function getTimeFormat() {
  return useClockStore.getState().timeFormat
}
