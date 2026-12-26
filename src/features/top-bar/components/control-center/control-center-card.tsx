import { Power, Settings, Sun, Volume2, type LucideIcon } from "lucide-react"

import { BatteryIcon } from "@/components/battery-icon"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Field } from "@/components/ui/field"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { Separator } from "@/components/ui/separator"
import { Slider } from "@/components/ui/slider"
import { QuickSettingsGrid } from "@/features/top-bar/components/control-center/quick-settings"
import { useBattery } from "@/hooks/use-battery"
import { getInitials } from "@/lib/common/initials"
import { USER } from "@/lib/session/profile"
import type { ToggleKey, ToggleState } from "@/store/settings"

function SliderRow({
  icon: Icon,
  label,
  accent,
  value,
  onValueChange,
}: {
  icon: LucideIcon
  label: string
  accent: "sky" | "mint"
  value: number
  onValueChange: (value: number) => void
}) {
  return (
    <Field orientation="horizontal" className="gap-3 px-1">
      <Icon
        aria-hidden="true"
        className="size-4 shrink-0 text-muted-foreground"
      />
      <Slider
        variant={accent}
        value={[value]}
        onValueChange={(next) =>
          onValueChange(Array.isArray(next) ? next[0] : next)
        }
        aria-label={label}
        className="flex-1"
      />
    </Field>
  )
}

function BatteryItem() {
  const battery = useBattery()
  if (battery.status !== "supported") return null
  return (
    <Item variant="muted" size="xs">
      <ItemMedia variant="icon">
        <BatteryIcon battery={battery.battery} />
      </ItemMedia>
      <ItemContent>
        <ItemTitle>Battery</ItemTitle>
      </ItemContent>
      <ItemActions className="text-muted-foreground tabular-nums">
        {Math.round(battery.battery.level * 100)}%
      </ItemActions>
    </Item>
  )
}

/** Control center panel with quick toggles, Wi-Fi panel, sliders, and profile actions. */
export function ControlCenterCard({
  quickSettings: state,
  wifiNetworkId,
  unlockedWifiIds,
  wifiAutoConnect,
  onToggle,
  onConnectWifi,
  onDisconnectWifi,
  onWifiAutoConnectChange,
  volume,
  brightness,
  onVolumeChange,
  onBrightnessChange,
  onSettingsOpen,
  onSessionOpen,
}: {
  quickSettings: ToggleState
  wifiNetworkId: string | null
  unlockedWifiIds: string[]
  wifiAutoConnect: boolean
  onToggle: (key: ToggleKey) => void
  onConnectWifi: (id: string, password?: string) => Promise<boolean>
  onDisconnectWifi: () => void
  onWifiAutoConnectChange: (enabled: boolean) => void
  volume: number
  brightness: number
  onVolumeChange: (value: number) => void
  onBrightnessChange: (value: number) => void
  onSettingsOpen: () => void
  onSessionOpen: () => void
}) {
  return (
    <Card variant="panel" className="w-full">
      <CardContent className="flex flex-col gap-3">
        <QuickSettingsGrid
          state={state}
          wifiNetworkId={wifiNetworkId}
          unlockedWifiIds={unlockedWifiIds}
          wifiAutoConnect={wifiAutoConnect}
          onToggle={onToggle}
          onConnectWifi={onConnectWifi}
          onDisconnectWifi={onDisconnectWifi}
          onWifiAutoConnectChange={onWifiAutoConnectChange}
        />

        <div className="flex flex-col gap-2.5">
          <BatteryItem />
          <SliderRow
            icon={Volume2}
            label="System volume"
            accent="sky"
            value={volume}
            onValueChange={onVolumeChange}
          />
          <SliderRow
            icon={Sun}
            label="Brightness"
            accent="mint"
            value={brightness}
            onValueChange={onBrightnessChange}
          />
        </div>

        <Separator />

        <Item className="gap-2.5 p-0">
          <ItemMedia>
            <Avatar className="size-9">
              <AvatarImage src={USER.avatarUrl} alt={USER.name} />
              <AvatarFallback className="text-xs">
                {getInitials(USER.name)}
              </AvatarFallback>
            </Avatar>
          </ItemMedia>
          <ItemContent className="min-w-0 gap-0">
            <ItemTitle>{USER.displayName}</ItemTitle>
            <ItemDescription className="text-xs">{USER.role}</ItemDescription>
          </ItemContent>
          <ItemActions>
            <Button
              variant="tile"
              size="icon-lg"
              shape="circle"
              aria-label="Settings"
              onClick={onSettingsOpen}
            >
              <Settings />
            </Button>
            <Button
              variant="tileDanger"
              size="icon-lg"
              shape="circle"
              aria-label="Session options"
              aria-haspopup="dialog"
              onClick={onSessionOpen}
            >
              <Power />
            </Button>
          </ItemActions>
        </Item>
      </CardContent>
    </Card>
  )
}
