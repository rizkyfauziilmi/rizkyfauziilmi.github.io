import * as React from "react"

import { resolveClockNow } from "@/lib/system/os-clock"
import { useClockStore } from "@/store/clock"

const CLOCK_TICK_MS = 250

let currentRealTime = Date.now()
const listeners = new Set<() => void>()
let tickTimer: ReturnType<typeof setInterval> | null = null

function notifyRealClock() {
  currentRealTime = Date.now()
  for (const listener of listeners) {
    listener()
  }
}

/** Subscribes to the single shared real-time ticker used for elapsed durations. */
export function subscribeRealClock(listener: () => void) {
  listeners.add(listener)
  currentRealTime = Date.now()
  listener()
  if (tickTimer === null) {
    tickTimer = setInterval(notifyRealClock, CLOCK_TICK_MS)
  }
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0 && tickTimer !== null) {
      clearInterval(tickTimer)
      tickTimer = null
    }
  }
}

/** Returns the latest shared real-time snapshot in milliseconds. */
export function getRealClockSnapshot() {
  return currentRealTime
}

/** Returns the active display format for clock times. */
export function useTimeFormat() {
  return useClockStore((state) => state.timeFormat)
}

/** Returns whether clock displays include seconds. */
export function useShowSeconds() {
  return useClockStore((state) => state.showSeconds)
}

/** Returns the active date-fns pattern for calendar date displays. */
export function useDateFormat() {
  return useClockStore((state) => state.dateFormat)
}

/** Returns the shared real-time snapshot without applying manual clock offsets. */
export function useRealNow(): number {
  return React.useSyncExternalStore(subscribeRealClock, getRealClockSnapshot)
}

/**
 * Returns the shared simulated OS wall-clock timestamp. Automatic mode follows
 * browser time; manual mode adds the persisted offset. Formatting is separate.
 */
export function useClockNow(): number {
  const realNow = useRealNow()
  const manualOffsetMs = useClockStore((state) =>
    state.clockMode === "manual" ? state.manualOffsetMs : 0
  )
  return resolveClockNow({ clockMode: "manual", manualOffsetMs }, realNow)
}
