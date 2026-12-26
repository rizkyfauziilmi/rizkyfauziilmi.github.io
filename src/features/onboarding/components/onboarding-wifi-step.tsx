import { WifiNetworkList } from "@/components/network/wifi-network-list"
import { Button } from "@/components/ui/button"
import { getWifiConnectionStatus, getWifiNetwork } from "@/lib/system/network"
import { useSettingsStore } from "@/store/settings"

type OnboardingWifiStepProps = {
  finishing: boolean
  onBack: () => void
  onSkip: () => void
  onFinish: () => void
}

/** Final onboarding step that optionally connects to a Wi-Fi network. */
export function OnboardingWifiStep({
  finishing,
  onBack,
  onSkip,
  onFinish,
}: OnboardingWifiStepProps) {
  const wifi = useSettingsStore((state) => state.wifi)
  const wifiNetworkId = useSettingsStore((state) => state.wifiNetworkId)
  const unlockedWifiIds = useSettingsStore((state) => state.unlockedWifiIds)
  const wifiAutoConnect = useSettingsStore((state) => state.wifiAutoConnect)
  const connectWifi = useSettingsStore((state) => state.connectWifi)
  const disconnectWifi = useSettingsStore((state) => state.disconnectWifi)
  const setWifiAutoConnect = useSettingsStore(
    (state) => state.setWifiAutoConnect
  )
  const connected = wifi && getWifiNetwork(wifiNetworkId) !== undefined

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <p className="text-xs text-muted-foreground">
          {getWifiConnectionStatus({ wifi, wifiNetworkId })}
        </p>
        <WifiNetworkList
          wifi={wifi}
          wifiNetworkId={wifiNetworkId}
          unlockedWifiIds={unlockedWifiIds}
          wifiAutoConnect={wifiAutoConnect}
          onConnectWifi={connectWifi}
          onDisconnectWifi={disconnectWifi}
          onWifiAutoConnectChange={setWifiAutoConnect}
          className="max-h-64"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={finishing}
          onClick={onBack}
        >
          Back
        </Button>
        <div className="flex items-center gap-2">
          {connected ? null : (
            <Button
              type="button"
              variant="ghost"
              disabled={finishing}
              onClick={onSkip}
            >
              Skip for now
            </Button>
          )}
          <Button
            type="button"
            disabled={finishing}
            aria-busy={finishing || undefined}
            onClick={onFinish}
          >
            {finishing ? "Finishing…" : "Finish setup"}
          </Button>
        </div>
      </div>
    </div>
  )
}
