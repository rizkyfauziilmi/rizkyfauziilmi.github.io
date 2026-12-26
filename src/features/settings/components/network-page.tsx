import { Bluetooth, Info } from "lucide-react"

import { WifiNetworkList } from "@/components/network/wifi-network-list"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Switch } from "@/components/ui/switch"
import { SettingsSection } from "@/features/settings/components/settings-section"
import { getWifiConnectionStatus } from "@/lib/system/network"
import { useSettingsStore } from "@/store/settings"

function WifiSection() {
  const wifi = useSettingsStore((state) => state.wifi)
  const wifiNetworkId = useSettingsStore((state) => state.wifiNetworkId)
  const unlockedWifiIds = useSettingsStore((state) => state.unlockedWifiIds)
  const wifiAutoConnect = useSettingsStore((state) => state.wifiAutoConnect)
  const toggle = useSettingsStore((state) => state.toggle)
  const connectWifi = useSettingsStore((state) => state.connectWifi)
  const disconnectWifi = useSettingsStore((state) => state.disconnectWifi)
  const setWifiAutoConnect = useSettingsStore(
    (state) => state.setWifiAutoConnect
  )

  return (
    <SettingsSection
      id="wifi"
      title="Wi-Fi"
      description={getWifiConnectionStatus({ wifi, wifiNetworkId })}
      action={
        <Switch
          checked={wifi}
          onCheckedChange={() => toggle("wifi")}
          aria-label="Wi-Fi"
        />
      }
    >
      <WifiNetworkList
        wifi={wifi}
        wifiNetworkId={wifiNetworkId}
        unlockedWifiIds={unlockedWifiIds}
        wifiAutoConnect={wifiAutoConnect}
        onConnectWifi={connectWifi}
        onDisconnectWifi={disconnectWifi}
        onWifiAutoConnectChange={setWifiAutoConnect}
      />
    </SettingsSection>
  )
}

function BluetoothSection() {
  const bluetooth = useSettingsStore((state) => state.bluetooth)
  const toggle = useSettingsStore((state) => state.toggle)

  return (
    <SettingsSection
      id="bluetooth"
      title="Bluetooth"
      description="Toggle the simulated Bluetooth radio."
      action={
        <Switch
          checked={bluetooth}
          onCheckedChange={() => toggle("bluetooth")}
          aria-label="Bluetooth"
        />
      }
    >
      <Empty className="border border-dashed p-4">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Bluetooth aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>
            {bluetooth ? "No Bluetooth devices found" : "Bluetooth is off"}
          </EmptyTitle>
        </EmptyHeader>
      </Empty>
    </SettingsSection>
  )
}

function AirplaneModeSection() {
  const airplane = useSettingsStore((state) => state.airplane)
  const toggle = useSettingsStore((state) => state.toggle)

  return (
    <SettingsSection
      id="airplane-mode"
      title="Airplane Mode"
      description="Disable wireless connections."
      action={
        <Switch
          checked={airplane}
          onCheckedChange={() => toggle("airplane")}
          aria-label="Airplane Mode"
        />
      }
    >
      {airplane ? (
        <Alert>
          <Info aria-hidden="true" />
          <AlertTitle>Airplane mode is on</AlertTitle>
          <AlertDescription>
            Wi-Fi and Bluetooth were turned off. Turning airplane mode off will
            not restore them automatically.
          </AlertDescription>
        </Alert>
      ) : (
        <p className="text-xs text-muted-foreground">
          Enabling airplane mode turns off Wi-Fi and Bluetooth.
        </p>
      )}
    </SettingsSection>
  )
}

/** Network settings for Wi-Fi, simulated Bluetooth, and airplane mode. */
export function NetworkPage() {
  return (
    <ScrollArea className="h-full">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 p-5 @xl/settings:p-6 @3xl/settings:p-8">
        <header className="flex flex-col gap-1">
          <h1 className="cn-font-heading text-lg font-semibold">Network</h1>
          <p className="text-sm text-muted-foreground">
            Manage Wi-Fi, Bluetooth, and airplane mode.
          </p>
        </header>

        <div className="flex flex-col gap-4">
          <WifiSection />
          <BluetoothSection />
          <AirplaneModeSection />
        </div>
      </div>
    </ScrollArea>
  )
}
