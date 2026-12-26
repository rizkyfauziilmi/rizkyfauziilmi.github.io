import { WifiNetworkList } from "@/components/network/wifi-network-list"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { CollapsibleContent } from "@/components/ui/collapsible"
import { getWifiConnectionStatus } from "@/lib/system/network"

type WifiNetworkPanelProps = {
  wifi: boolean
  wifiNetworkId: string | null
  unlockedWifiIds: string[]
  wifiAutoConnect: boolean
  onConnectWifi: (id: string, password?: string) => Promise<boolean>
  onDisconnectWifi: () => void
  onWifiAutoConnectChange: (enabled: boolean) => void
}

/**
 * Expandable Control Center Wi-Fi panel; shares the network list and
 * password challenge behavior with the Settings Network tab.
 */
export function WifiNetworkPanel({
  wifi,
  wifiNetworkId,
  unlockedWifiIds,
  wifiAutoConnect,
  onConnectWifi,
  onDisconnectWifi,
  onWifiAutoConnectChange,
}: WifiNetworkPanelProps) {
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
            {getWifiConnectionStatus({ wifi, wifiNetworkId })}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <WifiNetworkList
            wifi={wifi}
            wifiNetworkId={wifiNetworkId}
            unlockedWifiIds={unlockedWifiIds}
            wifiAutoConnect={wifiAutoConnect}
            onConnectWifi={onConnectWifi}
            onDisconnectWifi={onDisconnectWifi}
            onWifiAutoConnectChange={onWifiAutoConnectChange}
            className="max-h-64"
          />
        </CardContent>
      </Card>
    </CollapsibleContent>
  )
}
