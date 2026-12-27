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
import { validateDateFormat } from "@/lib/system/date-format"
import { createPersistStorage } from "@/store/storage"

type ClockPreferenceUpdate = {
  timeFormat: TimeFormat
  /** Optional seconds display choice applied with the other choices. */
  showSeconds?: boolean
  /** Optional valid date-fns pattern applied with the other choices. */
  dateFormat?: string
  clockMode: ClockPreferences["clockMode"]
  /** Required for manual mode; applied as a local target instant. */
  manualTarget?: Date
}

type ClockStore = ClockPreferences & {
  setTimeFormat: (timeFormat: TimeFormat) => void
  setShowSeconds: (showSeconds: boolean) => void
  /** Applies a validated date-fns pattern; returns false when invalid. */
  setDateFormat: (dateFormat: string) => boolean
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
      setShowSeconds: (showSeconds) =>
        set((state) =>
          state.showSeconds === showSeconds ? state : { showSeconds }
        ),
      setDateFormat: (dateFormat) => {
        const result = validateDateFormat(dateFormat)
        if (!result.valid) return false
        set((state) =>
          state.dateFormat === result.pattern
            ? state
            : { dateFormat: result.pattern }
        )
        return true
      },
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
      applyClockPreferences: ({
        timeFormat,
        showSeconds,
        dateFormat,
        clockMode,
        manualTarget,
      }) => {
        let nextDateFormat: string | undefined
        if (dateFormat !== undefined) {
          const result = validateDateFormat(dateFormat)
          if (!result.valid) return false
          nextDateFormat = result.pattern
        }
        if (clockMode === "automatic") {
          set((state) => ({
            timeFormat,
            showSeconds: showSeconds ?? state.showSeconds,
            dateFormat: nextDateFormat ?? state.dateFormat,
            clockMode: "automatic",
            manualOffsetMs: 0,
          }))
          return true
        }
        if (!manualTarget) return false
        const manualOffsetMs = getManualOffset(manualTarget)
        if (manualOffsetMs === null) return false
        set((state) => ({
          timeFormat,
          showSeconds: showSeconds ?? state.showSeconds,
          dateFormat: nextDateFormat ?? state.dateFormat,
          clockMode: "manual",
          manualOffsetMs,
        }))
        return true
      },
    }),
    {
      name: "clock",
      version: 3,
      storage: createPersistStorage<ClockPreferences>(),
      partialize: ({
        timeFormat,
        showSeconds,
        dateFormat,
        clockMode,
        manualOffsetMs,
      }): ClockPreferences => ({
        timeFormat,
        showSeconds,
        dateFormat,
        clockMode,
        manualOffsetMs,
      }),
      migrate: (persisted) => normalizeClockPreferences(persisted),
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

/** Reads whether clock displays include seconds outside React. */
export function getShowSeconds() {
  return useClockStore.getState().showSeconds
}

/** Reads the active date-fns date pattern outside React. */
export function getDateFormat() {
  return useClockStore.getState().dateFormat
}
