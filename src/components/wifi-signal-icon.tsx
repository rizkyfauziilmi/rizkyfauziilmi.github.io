import { Wifi, WifiHigh, WifiLow, type LucideIcon } from "lucide-react"

import type { WifiStrength } from "@/lib/system/network"

const WIFI_SIGNAL_ICONS: Record<WifiStrength, LucideIcon> = {
  1: WifiLow,
  2: WifiHigh,
  3: Wifi,
}

/** Returns the Lucide signal icon for a strength tier; missing strengths use full bars. */
export function getWifiSignalIcon(
  strength: WifiStrength | undefined
): LucideIcon {
  return strength === undefined ? Wifi : WIFI_SIGNAL_ICONS[strength]
}
