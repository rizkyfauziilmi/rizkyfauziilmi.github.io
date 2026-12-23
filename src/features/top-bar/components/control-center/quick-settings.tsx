import {
  Bluetooth,
  ChevronRight,
  Coffee,
  MoonStar,
  Plane,
  SunMoon,
  Wifi,
  type LucideIcon,
} from "lucide-react"

import { Toggle } from "@/components/ui/toggle"
import { useTheme } from "@/features/theme/hooks/use-theme"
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

export function QuickSettingsGrid({
  state,
  onToggle,
}: {
  state: ToggleState
  onToggle: (key: ToggleKey) => void
}) {
  return (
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
  )
}
