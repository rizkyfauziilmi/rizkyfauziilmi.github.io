import * as React from "react"

import { getRealClockSnapshot, subscribeRealClock } from "@/hooks/use-clock"

function subscribeNothing() {
  return () => undefined
}

/**
 * Returns milliseconds remaining until a target timestamp, updating while
 * mounted. Passing null avoids starting the shared clock timer. This measures
 * real elapsed time and is intentionally unaffected by manual OS clock offsets.
 */
export function useCountdown(target: number | null): number | null {
  const now = React.useSyncExternalStore(
    target === null ? subscribeNothing : subscribeRealClock,
    getRealClockSnapshot
  )
  if (target === null) return null
  return Math.max(0, target - now)
}
