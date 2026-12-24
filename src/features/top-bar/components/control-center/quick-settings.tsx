import * as React from "react"
import {
  Bluetooth,
  ChevronDown,
  ChevronRight,
  Coffee,
  MoonStar,
  Plane,
  SunMoon,
  Wifi,
  type LucideIcon,
} from "lucide-react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Toggle } from "@/components/ui/toggle"
import { WifiNetworkPanel } from "@/features/top-bar/components/control-center/wifi-network-panel"
import { useTheme } from "@/hooks/use-theme"
import type { ToggleKey, ToggleState } from "@/store/settings"

type QuickSetting = {
  icon: LucideIcon
  label: string
  id?: ToggleKey
  defaultPressed?: boolean
  hasSubmenu?: boolean
  themeToggle?: boolean
}

const quickSettings: QuickSetting[] = [
  {
    id: "wifi",
    icon: Wifi,
    label: "Wi-Fi",
    defaultPressed: true,
    hasSubmenu: true,
  },
  { id: "bluetooth", icon: Bluetooth, label: "Bluetooth", hasSubmenu: true },
  { id: "airplane", icon: Plane, label: "Airplane Mode" },
  { id: "nightLight", icon: MoonStar, label: "Night Light" },
  { icon: SunMoon, label: "Dark Mode", themeToggle: true },
  { id: "caffeine", icon: Coffee, label: "Caffeine" },
]

function QuickToggle({
  icon: Icon,
  label,
  id,
  defaultPressed,
  hasSubmenu,
  state,
  onToggle,
}: QuickSetting & {
  state: ToggleState
  onToggle: (key: ToggleKey) => void
}) {
  return (
    <Toggle
      variant="quick"
      size="lg"
      pressed={id ? state[id] : undefined}
      defaultPressed={id ? undefined : defaultPressed}
      onPressedChange={id ? () => onToggle(id) : undefined}
      aria-label={label}
    >
      <Icon className="size-4" />
      <span className="truncate">{label}</span>
      {hasSubmenu && <ChevronRight className="ml-auto size-3.5 opacity-60" />}
    </Toggle>
  )
}

function WifiQuickSetting({
  wifi,
  open,
  onToggle,
}: {
  wifi: boolean
  open: boolean
  onToggle: () => void
}) {
  return (
    <div className="flex gap-1.5">
      <Toggle
        variant="quick"
        size="lg"
        pressed={wifi}
        onPressedChange={onToggle}
        aria-label="Wi-Fi"
        className="min-w-0 flex-1"
      >
        <Wifi className="size-4" />
        <span className="truncate">Wi-Fi</span>
      </Toggle>
      <CollapsibleTrigger
        render={
          <Button
            variant="tile"
            size="icon-lg"
            shape="circle"
            aria-label="Wi-Fi networks"
          />
        }
      >
        <ChevronDown
          className={cn("size-4 transition-transform", open && "rotate-180")}
        />
      </CollapsibleTrigger>
    </div>
  )
}

function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const prefersDark =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  const isDark = theme === "dark" || (theme === "system" && prefersDark)

  return (
    <Toggle
      variant="quick"
      size="lg"
      pressed={isDark}
      onPressedChange={(pressed) => setTheme(pressed ? "dark" : "light")}
      aria-label="Dark Mode"
    >
      <SunMoon className="size-4" />
      <span className="truncate">Dark Mode</span>
    </Toggle>
  )
}

/** Quick-toggle grid with an expandable Wi-Fi submenu and theme toggle. */
export function QuickSettingsGrid({
  state,
  wifiNetworkId,
  unlockedWifiIds,
  wifiAutoConnect,
  onToggle,
  onConnectWifi,
  onDisconnectWifi,
  onWifiAutoConnectChange,
}: {
  state: ToggleState
  wifiNetworkId: string | null
  unlockedWifiIds: string[]
  wifiAutoConnect: boolean
  onToggle: (key: ToggleKey) => void
  onConnectWifi: (id: string) => void
  onDisconnectWifi: () => void
  onWifiAutoConnectChange: (enabled: boolean) => void
}) {
  const [wifiOpen, setWifiOpen] = React.useState(false)

  return (
    <Collapsible open={wifiOpen} onOpenChange={setWifiOpen}>
      <div className="grid grid-cols-2 gap-2">
        {quickSettings.map((setting) =>
          setting.id === "wifi" ? (
            <WifiQuickSetting
              key={setting.label}
              wifi={state.wifi}
              open={wifiOpen}
              onToggle={() => onToggle("wifi")}
            />
          ) : setting.themeToggle ? (
            <ThemeToggle key={setting.label} />
          ) : (
            <QuickToggle
              key={setting.label}
              {...setting}
              state={state}
              onToggle={onToggle}
            />
          )
        )}
      </div>
      <WifiNetworkPanel
        wifi={state.wifi}
        wifiNetworkId={wifiNetworkId}
        unlockedWifiIds={unlockedWifiIds}
        wifiAutoConnect={wifiAutoConnect}
        onConnectWifi={onConnectWifi}
        onDisconnectWifi={onDisconnectWifi}
        onWifiAutoConnectChange={onWifiAutoConnectChange}
      />
    </Collapsible>
  )
}
