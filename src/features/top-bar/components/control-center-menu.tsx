import * as React from "react"
import { LayoutGrid } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import { ControlCenterCard } from "@/features/top-bar/components/control-center-card"
import { LogoutDialog } from "@/features/session/components/logout-dialog"
import { ShutdownDialog } from "@/features/session/components/shutdown-dialog"
import { useSessionStore } from "@/store/session"
import { useSettingsStore } from "@/store/settings"

export function ControlCenterMenu() {
  const screen = useSessionStore((state) => state.screen)
  return <ControlCenterPopover key={screen} />
}

function ControlCenterPopover() {
  const settings = useSettingsStore()
  const lock = useSessionStore((state) => state.lock)
  const [open, setOpen] = React.useState(false)
  const [logoutOpen, setLogoutOpen] = React.useState(false)
  const [shutdownOpen, setShutdownOpen] = React.useState(false)

  return (
    <>
      <Popover open={open} onOpenChange={(nextOpen) => setOpen(nextOpen)}>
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
            onLock={() => {
              setOpen(false)
              lock()
            }}
            onLogout={() => {
              setOpen(false)
              setLogoutOpen(true)
            }}
            onShutdown={() => {
              setOpen(false)
              setShutdownOpen(true)
            }}
          />
        </PopoverContent>
      </Popover>
      <LogoutDialog open={logoutOpen} onOpenChange={setLogoutOpen} />
      <ShutdownDialog open={shutdownOpen} onOpenChange={setShutdownOpen} />
    </>
  )
}
