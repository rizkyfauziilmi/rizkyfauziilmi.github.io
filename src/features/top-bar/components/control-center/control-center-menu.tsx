import * as React from "react"
import { LayoutGrid } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import { ControlCenterCard } from "@/features/top-bar/components/control-center/control-center-card"
import { useSessionStore } from "@/store/session"
import { useSettingsStore } from "@/store/settings"

/** Control center popover trigger; remounts when the session screen changes. */
export function ControlCenterMenu() {
  const screen = useSessionStore((state) => state.screen)
  return <ControlCenterPopover key={screen} />
}

function ControlCenterPopover() {
  const settings = useSettingsStore()
  const openSessionActions = useSessionStore(
    (state) => state.openSessionActions
  )
  const [open, setOpen] = React.useState(false)

  return (
    <Popover open={open} onOpenChange={(nextOpen) => setOpen(nextOpen)}>
      <PopoverTrigger
        render={
          <Button
            variant="tile"
            size="icon-sm"
            shape="rounded"
            aria-label="Open control center"
          />
        }
      >
        <LayoutGrid />
      </PopoverTrigger>
      <PopoverContent
        variant="panel"
        align="end"
        alignOffset={-12}
        sideOffset={16}
        className="w-[360px] max-w-[calc(100vw-1rem)]"
      >
        <PopoverTitle className="sr-only">Control center</PopoverTitle>
        <ControlCenterCard
          quickSettings={settings}
          wifiNetworkId={settings.wifiNetworkId}
          unlockedWifiIds={settings.unlockedWifiIds}
          wifiAutoConnect={settings.wifiAutoConnect}
          onToggle={settings.toggle}
          onConnectWifi={settings.connectWifi}
          onDisconnectWifi={settings.disconnectWifi}
          onWifiAutoConnectChange={settings.setWifiAutoConnect}
          volume={settings.volume}
          brightness={settings.brightness}
          onVolumeChange={settings.setVolume}
          onBrightnessChange={settings.setBrightness}
          onSessionOpen={() => {
            setOpen(false)
            openSessionActions()
          }}
        />
      </PopoverContent>
    </Popover>
  )
}
