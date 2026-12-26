import * as React from "react"
import { Check, Lock } from "lucide-react"
import { cn } from "cn"

import { getWifiSignalIcon } from "@/components/wifi-signal-icon"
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
import {
  WIFI_NETWORKS,
  canConnectWifi,
  getWifiNetwork,
  type WifiNetwork,
} from "@/lib/system/network"

type WifiNetworkListProps = {
  wifi: boolean
  wifiNetworkId: string | null
  unlockedWifiIds: string[]
  wifiAutoConnect: boolean
  onConnectWifi: (id: string, password?: string) => Promise<boolean>
  onDisconnectWifi: () => void
  onWifiAutoConnectChange: (enabled: boolean) => void
  className?: string
}

/**
 * Shared Wi-Fi network list with inline password challenges used by both
 * Control Center and Settings so connection behavior stays identical.
 * Password verification is performed by the connection handler.
 */
export function WifiNetworkList({
  wifi,
  wifiNetworkId,
  unlockedWifiIds,
  wifiAutoConnect,
  onConnectWifi,
  onDisconnectWifi,
  onWifiAutoConnectChange,
  className,
}: WifiNetworkListProps) {
  const connected = wifi ? getWifiNetwork(wifiNetworkId) : undefined
  const [challengeId, setChallengeId] = React.useState<string | null>(null)
  const [answer, setAnswer] = React.useState("")
  const [error, setError] = React.useState(false)
  const [checking, setChecking] = React.useState(false)
  const mountedRef = React.useRef(true)

  React.useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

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
      void onConnectWifi(network.id)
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
    let connected: boolean
    try {
      connected = await onConnectWifi(network.id, answer)
    } catch {
      connected = false
    }
    if (!mountedRef.current) return
    if (!connected) {
      setChecking(false)
      setError(true)
      return
    }
    resetChallenge()
  }

  return (
    <div className={cn("overflow-x-hidden overflow-y-auto", className)}>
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
                className={cn(challengeOpen && "translate-y-0.5 self-start")}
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
                    onSubmit={(event) => void submitChallenge(event, network)}
                    className="flex w-full flex-col gap-1"
                  >
                    <Field data-invalid={error || undefined} className="gap-1">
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
  )
}
