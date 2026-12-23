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
  WifiOff,
} from "lucide-react"

import { Card } from "@/components/ui/card"
import { BatteryIcon } from "@/features/top-bar/components/battery-icon"
import { CalendarMenu } from "@/features/top-bar/components/calendar-menu"
import { ControlCenterMenu } from "@/features/top-bar/components/control-center-menu"
import { WorkspaceSwitcher } from "@/features/top-bar/components/workspace-switcher"
import { useBattery } from "@/features/top-bar/hooks/use-battery"
import { useSettingsStore } from "@/store/settings"

function BatteryStatusIcon() {
  const battery = useBattery()
  if (!battery) return null
  return (
    <span className="flex items-center gap-1">
      <BatteryIcon battery={battery} className="size-3.5" />
      <span className="text-xs tabular-nums">
        {Math.round(battery.level * 100)}%
      </span>
    </span>
  )
}

function VolumeStatusIcon({ volume }: { volume: number }) {
  const Icon = volume === 0 ? VolumeX : volume < 50 ? Volume1 : Volume2
  return <Icon className="size-3.5" />
}

function StatusIcons() {
  const { wifi, bluetooth, airplane, nightLight, caffeine, volume } =
    useSettingsStore()
  return (
    <div className="hidden items-center gap-2.5 text-muted-foreground sm:flex">
      {wifi ? <Wifi className="size-3.5" /> : <WifiOff className="size-3.5" />}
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

export function TopBar() {
  return (
    <header>
      <Card className="relative h-11 flex-row items-center justify-between gap-2 rounded-2xl bg-card px-3 py-0 ring-1 ring-foreground/5">
        <CalendarMenu />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          <WorkspaceSwitcher />
        </div>
        <div className="flex items-center gap-2">
          <StatusIcons />
          <ControlCenterMenu />
        </div>
      </Card>
    </header>
  )
}
