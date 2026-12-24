import * as React from "react"
import {
  Bluetooth,
  Check,
  ChevronDown,
  ChevronRight,
  Coffee,
  Lock,
  MoonStar,
  Plane,
  SunMoon,
  Wifi,
  type LucideIcon,
} from "lucide-react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { Field, FieldError } from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemFooter,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { Switch } from "@/components/ui/switch"
import { Toggle } from "@/components/ui/toggle"
import { useTheme } from "@/features/theme/hooks/use-theme"
import {
  WIFI_NETWORKS,
  canConnectWifi,
  getWifiNetwork,
  getWifiSignalIcon,
  isWifiPassword,
  type WifiNetwork,
} from "@/lib/system/network"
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

/**
 * Expandable Wi-Fi network list with inline password challenge forms.
 * Open or previously unlocked networks connect on click; the active one
 * disconnects when selected.
 */
function WifiNetworkPanel({
  wifi,
  wifiNetworkId,
  unlockedWifiIds,
  wifiAutoConnect,
  onConnectWifi,
  onDisconnectWifi,
  onWifiAutoConnectChange,
}: {
  wifi: boolean
  wifiNetworkId: string | null
  unlockedWifiIds: string[]
  wifiAutoConnect: boolean
  onConnectWifi: (id: string) => void
  onDisconnectWifi: () => void
  onWifiAutoConnectChange: (enabled: boolean) => void
}) {
  const connected = wifi ? getWifiNetwork(wifiNetworkId) : undefined
  const [challengeId, setChallengeId] = React.useState<string | null>(null)
  const [answer, setAnswer] = React.useState("")
  const [error, setError] = React.useState(false)
  const [checking, setChecking] = React.useState(false)

  const resetChallenge = () => {
    setChallengeId(null)
    setAnswer("")
    setError(false)
    setChecking(false)
  }

  const selectNetwork = (network: WifiNetwork, active: boolean) => {
    if (active) {
      resetChallenge()
      onDisconnectWifi()
      return
    }
    if (canConnectWifi(network, unlockedWifiIds)) {
      resetChallenge()
      onConnectWifi(network.id)
      return
    }
    setChallengeId((current) => (current === network.id ? null : network.id))
    setAnswer("")
    setError(false)
    setChecking(false)
  }

  const submitChallenge = async (
    event: React.FormEvent<HTMLFormElement>,
    network: WifiNetwork
  ) => {
    event.preventDefault()
    if (checking) return
    setChecking(true)
    setError(false)
    const valid = await isWifiPassword(network, answer)
    setChecking(false)
    if (!valid) {
      setError(true)
      return
    }
    onConnectWifi(network.id)
    resetChallenge()
  }

  return (
    <CollapsibleContent className="pt-2">
      <Card
        size="sm"
        className="gap-2 overflow-x-hidden rounded-2xl border border-border/60 bg-background/40 p-2 ring-0"
      >
        <CardHeader className="flex flex-row items-center justify-between gap-2 p-0">
          <CardTitle className="font-sans text-xs font-medium text-muted-foreground">
            Wi-Fi networks
          </CardTitle>
          <CardDescription className="text-right text-[11px]">
            {connected
              ? connected.name
              : wifi
                ? "Not connected"
                : "Wi-Fi is off"}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="max-h-64 overflow-x-hidden overflow-y-auto">
            <ItemGroup className="gap-1">
              <Item size="xs">
                <ItemContent className="min-w-0">
                  <ItemTitle>Auto-connect</ItemTitle>
                </ItemContent>
                <ItemActions>
                  <Switch
                    checked={wifiAutoConnect}
                    onCheckedChange={onWifiAutoConnectChange}
                    aria-label="Auto-connect when Wi-Fi turns on"
                  />
                </ItemActions>
              </Item>
              {WIFI_NETWORKS.map((network) => {
                const active = connected?.id === network.id
                const SignalIcon = getWifiSignalIcon(network.strength)
                const locked =
                  Boolean(network.passwordHash) &&
                  !canConnectWifi(network, unlockedWifiIds)
                const challengeOpen = challengeId === network.id
                return (
                  <Item
                    key={network.id}
                    variant={active ? "muted" : "interactive"}
                    size="xs"
                    className="gap-1.5"
                    aria-pressed={active}
                    aria-expanded={locked ? challengeOpen : undefined}
                    aria-label={`Connect to ${network.name}`}
                    onClick={() => selectNetwork(network, active)}
                  >
                    <ItemMedia variant="icon">
                      <SignalIcon className="size-3.5" />
                    </ItemMedia>
                    <ItemContent className="min-w-0">
                      <ItemTitle>{network.name}</ItemTitle>
                      {challengeOpen ? (
                        <ItemDescription>
                          {network.challenge?.prompt ??
                            "Enter the password to connect."}
                        </ItemDescription>
                      ) : null}
                    </ItemContent>
                    <ItemActions
                      className={cn(
                        challengeOpen && "translate-y-0.5 self-start"
                      )}
                    >
                      {active ? (
                        <Check className="size-4 text-sky" />
                      ) : locked ? (
                        <Lock className="size-3.5 text-muted-foreground" />
                      ) : null}
                    </ItemActions>
                    {challengeOpen ? (
                      <ItemFooter onClick={(event) => event.stopPropagation()}>
                        <form
                          onSubmit={(event) =>
                            void submitChallenge(event, network)
                          }
                          className="flex w-full flex-col gap-1"
                        >
                          <Field
                            data-invalid={error || undefined}
                            className="gap-1"
                          >
                            <InputGroup>
                              <InputGroupInput
                                value={answer}
                                onChange={(event) => {
                                  setAnswer(event.target.value)
                                  setError(false)
                                }}
                                placeholder="Password"
                                aria-label={`Password for ${network.name}`}
                                aria-invalid={error || undefined}
                                autoComplete="off"
                                autoFocus
                              />
                              <InputGroupAddon align="inline-end">
                                <InputGroupButton
                                  type="submit"
                                  size="xs"
                                  disabled={checking || !answer.trim()}
                                >
                                  {checking ? "Checking…" : "Connect"}
                                </InputGroupButton>
                              </InputGroupAddon>
                            </InputGroup>
                            {error ? (
                              <FieldError className="text-[11px]">
                                Wrong password
                              </FieldError>
                            ) : null}
                          </Field>
                        </form>
                      </ItemFooter>
                    ) : null}
                  </Item>
                )
              })}
            </ItemGroup>
          </div>
        </CardContent>
      </Card>
    </CollapsibleContent>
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
