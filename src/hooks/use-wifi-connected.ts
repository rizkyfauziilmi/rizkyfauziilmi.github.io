import { isWifiConnected } from "@/lib/system/network"
import { useSettingsStore } from "@/store/settings"

/** Subscribes to whether the simulated device has an active Wi-Fi connection. */
export function useWifiConnected(): boolean {
  return useSettingsStore(isWifiConnected)
}
