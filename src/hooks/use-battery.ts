import * as React from "react"

/** Battery level (0–1) and charging status reported by the browser. */
export type BatteryState = {
  level: number
  charging: boolean
}

/** Battery availability resolved from the browser Battery Status API. */
export type BatteryStatus =
  | { status: "loading" }
  | { status: "supported"; battery: BatteryState }
  | { status: "unsupported" }

type BatteryManagerLike = EventTarget & BatteryState

type NavigatorWithBattery = Navigator & {
  getBattery?: () => Promise<BatteryManagerLike>
}

function hasBatteryApi() {
  if (typeof navigator === "undefined") return false
  return typeof (navigator as NavigatorWithBattery).getBattery === "function"
}

function getBatteryManager(): Promise<BatteryManagerLike> | undefined {
  if (typeof navigator === "undefined") return undefined
  const getBattery = (navigator as NavigatorWithBattery).getBattery
  if (typeof getBattery !== "function") return undefined
  try {
    return Promise.resolve(getBattery.call(navigator))
  } catch (error) {
    return Promise.reject(error)
  }
}

/**
 * Subscribes to the Battery Status API when available.
 * Reports loading while pending and unsupported when absent or rejected.
 */
export function useBattery(): BatteryStatus {
  const [status, setStatus] = React.useState<BatteryStatus>(() =>
    hasBatteryApi() ? { status: "loading" } : { status: "unsupported" }
  )

  React.useEffect(() => {
    let manager: BatteryManagerLike | undefined
    let cancelled = false

    const promise = getBatteryManager()
    if (!promise) return undefined

    const update = () => {
      if (cancelled || !manager) return
      setStatus({
        status: "supported",
        battery: { level: manager.level, charging: manager.charging },
      })
    }

    promise
      .then((result) => {
        if (cancelled) return
        manager = result
        update()
        manager.addEventListener("levelchange", update)
        manager.addEventListener("chargingchange", update)
      })
      .catch(() => {
        if (!cancelled) setStatus({ status: "unsupported" })
      })

    return () => {
      cancelled = true
      manager?.removeEventListener("levelchange", update)
      manager?.removeEventListener("chargingchange", update)
    }
  }, [])

  return status
}
