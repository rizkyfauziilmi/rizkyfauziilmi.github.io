import {
  Lock,
  LogOut,
  Power,
  Settings,
  Sun,
  Volume2,
  type LucideIcon,
} from "lucide-react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { Separator } from "@/components/ui/separator"
import { Slider } from "@/components/ui/slider"
import { BatteryIcon } from "@/features/top-bar/components/battery-icon"
import { QuickSettingsGrid } from "@/features/top-bar/components/quick-settings"
import { useBattery } from "@/features/top-bar/hooks/use-battery"
import { USER } from "@/lib/session"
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
    <div className="flex items-center gap-3 px-1">
      <Icon className="size-4 shrink-0 text-muted-foreground" />
      <Slider
        variant={accent}
        value={[value]}
        onValueChange={(next) =>
          onValueChange(Array.isArray(next) ? next[0] : next)
        }
        aria-label={label}
        className="flex-1"
      />
    </div>
  )
}

function BatteryItem() {
  const battery = useBattery()
  if (!battery) return null
  return (
    <Item variant="muted" size="xs">
      <ItemMedia variant="icon">
        <BatteryIcon battery={battery} />
      </ItemMedia>
      <ItemContent>
        <ItemTitle>Battery</ItemTitle>
      </ItemContent>
      <ItemActions className="text-muted-foreground tabular-nums">
        {Math.round(battery.level * 100)}%
      </ItemActions>
    </Item>
  )
}

export function ControlCenterCard({
  quickSettings: state,
  onToggle,
  volume,
  brightness,
  onVolumeChange,
  onBrightnessChange,
  onLock,
  onLogout,
  onShutdown,
}: {
  quickSettings: ToggleState
  onToggle: (key: ToggleKey) => void
  volume: number
  brightness: number
  onVolumeChange: (value: number) => void
  onBrightnessChange: (value: number) => void
  onLock: () => void
  onLogout: () => void
  onShutdown: () => void
}) {
  return (
    <Card className="w-full gap-3 rounded-3xl py-3 [--card-spacing:--spacing(3)]">
      <CardContent className="flex flex-col gap-3">
        <QuickSettingsGrid state={state} onToggle={onToggle} />

        <div className="flex flex-col gap-2.5">
          <BatteryItem />
          <SliderRow
            icon={Volume2}
            label="Volume"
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

        <div className="flex items-center gap-2.5 px-0.5">
          <Avatar className="size-9">
            <AvatarImage src={USER.avatarUrl} alt={USER.name} />
            <AvatarFallback className="text-xs">{USER.initials}</AvatarFallback>
          </Avatar>
          <span className="min-w-0 flex-1 truncate text-sm font-medium">
            {USER.name}
          </span>
          <Button
            variant="tile"
            size="icon"
            aria-label="Settings"
            className="size-9 rounded-full"
          >
            <Settings />
          </Button>
          <Button
            variant="tile"
            size="icon"
            aria-label="Lock"
            className="size-9 rounded-full"
            onClick={onLock}
          >
            <Lock />
          </Button>
          <Button
            variant="tile"
            size="icon"
            aria-label="Log out"
            className="size-9 rounded-full"
            onClick={onLogout}
          >
            <LogOut />
          </Button>
          <Button
            variant="tileDanger"
            size="icon"
            aria-label="Power"
            className="size-9 rounded-full"
            onClick={onShutdown}
          >
            <Power />
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
