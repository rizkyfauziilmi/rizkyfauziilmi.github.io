import {
  Bluetooth,
  ChevronRight,
  Coffee,
  LayoutGrid,
  Lock,
  LogOut,
  MoonStar,
  Plane,
  Power,
  Settings,
  Sun,
  SunMoon,
  Volume2,
  Wifi,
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
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Separator } from "@/components/ui/separator"
import { Slider } from "@/components/ui/slider"
import { Toggle } from "@/components/ui/toggle"
import { useTheme } from "@/components/theme-provider"
import { useBattery } from "@/hooks/use-battery"
import {
  type ToggleKey,
  type ToggleState,
  useSettingsStore,
} from "@/store/settings"

import { BatteryIcon } from "./battery-icon"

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

function ControlCenterCard({
  quickSettings: state,
  onToggle,
  volume,
  brightness,
  onVolumeChange,
  onBrightnessChange,
}: {
  quickSettings: ToggleState
  onToggle: (key: ToggleKey) => void
  volume: number
  brightness: number
  onVolumeChange: (value: number) => void
  onBrightnessChange: (value: number) => void
}) {
  return (
    <Card className="w-full gap-3 rounded-3xl py-3 [--card-spacing:--spacing(3)]">
      <CardContent className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-2">
          {quickSettings.map((setting) =>
            setting.themeToggle ? (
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
            <AvatarImage
              src="https://avatars.githubusercontent.com/u/104153142?v=4"
              alt="Rizky Fauzi Ilmi"
            />
            <AvatarFallback className="text-xs">RF</AvatarFallback>
          </Avatar>
          <span className="min-w-0 flex-1 truncate text-sm font-medium">
            Rizky Fauzi Ilmi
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
          >
            <Lock />
          </Button>
          <Button
            variant="tile"
            size="icon"
            aria-label="Log out"
            className="size-9 rounded-full"
          >
            <LogOut />
          </Button>
          <Button
            variant="tileDanger"
            size="icon"
            aria-label="Power"
            className="size-9 rounded-full"
          >
            <Power />
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

export function ControlCenterMenu() {
  const settings = useSettingsStore()
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="tile"
            size="icon-sm"
            aria-label="Open control center"
            className="rounded-lg"
          />
        }
      >
        <LayoutGrid />
      </PopoverTrigger>
      <PopoverContent
        align="end"
        alignOffset={-12}
        sideOffset={16}
        className="w-[360px] max-w-[calc(100vw-1rem)] gap-0 rounded-3xl bg-transparent p-0 shadow-xl ring-0"
      >
        <PopoverTitle className="sr-only">Control center</PopoverTitle>
        <ControlCenterCard
          quickSettings={settings}
          onToggle={settings.toggle}
          volume={settings.volume}
          brightness={settings.brightness}
          onVolumeChange={settings.setVolume}
          onBrightnessChange={settings.setBrightness}
        />
      </PopoverContent>
    </Popover>
  )
}
