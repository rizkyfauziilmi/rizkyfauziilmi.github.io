import {
  Bluetooth,
  BluetoothOff,
  Coffee,
  MoonStar,
  Plane,
  Volume1,
  Volume2,
  VolumeX,
  Wifi,
  WifiHigh,
  WifiLow,
  WifiOff,
} from "lucide-react"

import { BatteryIcon } from "@/components/battery-icon"
import { Card } from "@/components/ui/card"
import { getWifiNetwork, type WifiNetwork } from "@/lib/system/network"
import { CalendarMenu } from "@/features/top-bar/components/status/calendar-menu"
import { MusicStatus } from "@/features/top-bar/components/status/music-status"
import { ControlCenterMenu } from "@/features/top-bar/components/control-center/control-center-menu"
import { useBattery } from "@/hooks/use-battery"
import { useSettingsStore } from "@/store/settings"

function BatteryStatusIcon() {
  const battery = useBattery()
  if (battery.status !== "supported") return null
  return (
    <span className="flex items-center gap-1">
      <BatteryIcon battery={battery.battery} className="size-3.5" />
      <span className="text-xs tabular-nums">
        {Math.round(battery.battery.level * 100)}%
      </span>
    </span>
  )
}

function VolumeStatusIcon({ volume }: { volume: number }) {
  const Icon = volume === 0 ? VolumeX : volume < 50 ? Volume1 : Volume2
  return <Icon className="size-3.5" />
}

function WifiStatusIcon({ network }: { network: WifiNetwork | undefined }) {
  if (!network) return <WifiOff className="size-3.5" />
  if (network.strength === 3) return <Wifi className="size-3.5" />
  if (network.strength === 2) return <WifiHigh className="size-3.5" />
  return <WifiLow className="size-3.5" />
}

function StatusIcons() {
  const wifi = useSettingsStore((state) => state.wifi)
  const wifiNetworkId = useSettingsStore((state) => state.wifiNetworkId)
  const bluetooth = useSettingsStore((state) => state.bluetooth)
  const airplane = useSettingsStore((state) => state.airplane)
  const nightLight = useSettingsStore((state) => state.nightLight)
  const caffeine = useSettingsStore((state) => state.caffeine)
  const volume = useSettingsStore((state) => state.volume)
  const connectedNetwork = wifi ? getWifiNetwork(wifiNetworkId) : undefined

  return (
    <div className="hidden items-center gap-2.5 text-muted-foreground sm:flex">
      <WifiStatusIcon network={connectedNetwork} />
      {bluetooth ? (
        <Bluetooth className="size-3.5" />
      ) : (
        <BluetoothOff className="size-3.5" />
      )}
      {airplane && <Plane className="size-3.5 rotate-45" />}
      {nightLight && <MoonStar className="size-3.5" />}
      {caffeine && <Coffee className="size-3.5" />}
      <VolumeStatusIcon volume={volume} />
      <BatteryStatusIcon />
    </div>
  )
}

/** Desktop top bar with calendar, centered music tray, status icons, and control center. */
export function TopBar() {
  return (
    <header className="relative z-[95]">
      <Card variant="bar" className="relative">
        <div className="grid w-full min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,auto)_minmax(0,1fr)] items-center gap-2">
          <div className="min-w-0 justify-self-start">
            <CalendarMenu />
          </div>
          <div
            data-slot="music-tray"
            className="w-40 min-w-0 justify-self-center lg:w-44 xl:w-48"
          >
            <MusicStatus />
          </div>
          <div className="flex min-w-0 items-center justify-end gap-2 justify-self-end">
            <StatusIcons />
            <ControlCenterMenu />
          </div>
        </div>
      </Card>
    </header>
  )
}
