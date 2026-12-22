import { useState } from "react"
import {
  Bluetooth,
  BluetoothOff,
  Coffee,
  MoonStar,
  Plane,
  Wifi,
  WifiOff,
} from "lucide-react"

import { Card } from "@/components/ui/card"
import { useBattery } from "@/hooks/use-battery"

import { BatteryIcon } from "./battery-icon"
import { CalendarMenu } from "./calendar-menu"
import {
  ControlCenterMenu,
  type QuickSettingKey,
  type QuickSettingState,
} from "./control-center-menu"
import { WorkspaceSwitcher } from "./workspace-switcher"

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

function StatusIcons({
  wifi,
  bluetooth,
  airplane,
  nightLight,
  caffeine,
}: QuickSettingState) {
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
      <BatteryStatusIcon />
    </div>
  )
}

export function TopBar() {
  const [quickSettings, setQuickSettings] = useState<QuickSettingState>({
    wifi: true,
    bluetooth: false,
    airplane: false,
    nightLight: false,
    caffeine: false,
  })

  const toggleQuickSetting = (key: QuickSettingKey) =>
    setQuickSettings((current) => ({ ...current, [key]: !current[key] }))

  return (
    <header>
      <Card className="relative h-11 flex-row items-center justify-between gap-2 rounded-2xl bg-card px-3 py-0 ring-1 ring-foreground/5">
        <CalendarMenu />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          <WorkspaceSwitcher />
        </div>
        <div className="flex items-center gap-2">
          <StatusIcons {...quickSettings} />
          <ControlCenterMenu
            quickSettings={quickSettings}
            onToggle={toggleQuickSetting}
          />
        </div>
      </Card>
    </header>
  )
}
