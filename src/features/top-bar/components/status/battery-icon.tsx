import {
  Battery,
  BatteryCharging,
  BatteryFull,
  BatteryLow,
  BatteryMedium,
} from "lucide-react"

import type { BatteryState } from "@/features/top-bar/hooks/use-battery"

/** Battery status icon chosen from charging state and level thresholds. */
export function BatteryIcon({
  battery,
  className,
}: {
  battery: BatteryState
  className?: string
}) {
  if (battery.charging) return <BatteryCharging className={className} />
  if (battery.level <= 0.1) return <Battery className={className} />
  if (battery.level <= 0.3) return <BatteryLow className={className} />
  if (battery.level <= 0.6) return <BatteryMedium className={className} />
  return <BatteryFull className={className} />
}
