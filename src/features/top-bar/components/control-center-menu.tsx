import { LayoutGrid } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import { ControlCenterCard } from "@/features/top-bar/components/control-center-card"
import { useSettingsStore } from "@/store/settings"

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
