import * as React from "react"

const CLOCK_TICK_MS = 250

let currentTime = Date.now()
const listeners = new Set<() => void>()
let tickTimer: ReturnType<typeof setInterval> | null = null

function notifyClock() {
  currentTime = Date.now()
  for (const listener of listeners) {
    listener()
  }
}

function subscribeClock(listener: () => void) {
  listeners.add(listener)
  currentTime = Date.now()
  listener()
  if (tickTimer === null) {
    tickTimer = setInterval(notifyClock, CLOCK_TICK_MS)
  }
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0 && tickTimer !== null) {
      clearInterval(tickTimer)
      tickTimer = null
    }
  }
}

function subscribeNothing() {
  return () => undefined
}

function getClockSnapshot() {
  return currentTime
}

/** Returns the shared wall-clock timestamp in milliseconds. */
export function useClockNow(): number {
  return React.useSyncExternalStore(subscribeClock, getClockSnapshot)
}

/**
 * Returns milliseconds remaining until a target timestamp, updating while
 * mounted. Passing null avoids starting the shared clock timer.
 */
export function useCountdown(target: number | null): number | null {
  const now = React.useSyncExternalStore(
    target === null ? subscribeNothing : subscribeClock,
    getClockSnapshot
  )
  if (target === null) return null
  return Math.max(0, target - now)
}
