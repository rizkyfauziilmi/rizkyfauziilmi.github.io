import * as React from "react"

/** Battery level (0–1) and charging status reported by the browser. */
export type BatteryState = {
  level: number
  charging: boolean
}

type BatteryManagerLike = EventTarget & BatteryState

function getBatteryManager() {
  if (typeof navigator === "undefined") return undefined
  const nav = navigator as Navigator & {
    getBattery?: () => Promise<BatteryManagerLike>
  }
  return nav.getBattery?.()
}

/**
 * Subscribes to the Battery Status API when available.
 * Returns `null` while loading or when the browser lacks support.
 */
export function useBattery() {
  const [battery, setBattery] = React.useState<BatteryState | null>(null)

  React.useEffect(() => {
    let manager: BatteryManagerLike | undefined
    let cancelled = false

    const update = () => {
      if (manager) {
        setBattery({ level: manager.level, charging: manager.charging })
      }
    }

    const promise = getBatteryManager()
    if (!promise) return

    promise
      .then((result) => {
        if (cancelled) return
        manager = result
        update()
        manager.addEventListener("levelchange", update)
        manager.addEventListener("chargingchange", update)
      })
      .catch(() => {})

    return () => {
      cancelled = true
      manager?.removeEventListener("levelchange", update)
      manager?.removeEventListener("chargingchange", update)
    }
  }, [])

  return battery
}
