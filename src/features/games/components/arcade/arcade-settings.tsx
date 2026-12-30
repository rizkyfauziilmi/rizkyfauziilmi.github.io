import { Maximize2, Minimize2, Settings2 } from "lucide-react"

import { Card } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type { ArcadeDisplayMode } from "@/store/settings"

type ArcadeSettingsProps = {
  displayMode: ArcadeDisplayMode
  fullscreenSupported: boolean
  animations: boolean
  onDisplayModeChange: (mode: ArcadeDisplayMode) => void
  onAnimationsChange: (enabled: boolean) => void
}

/** Arcade preferences for display mode and animations. */
export function ArcadeSettings({
  displayMode,
  fullscreenSupported,
  animations,
  onDisplayModeChange,
  onAnimationsChange,
}: ArcadeSettingsProps) {
  return (
    <div className="mx-auto flex h-full w-full max-w-2xl items-center overflow-y-auto py-2">
      <Card className="w-full gap-0 p-0">
        <div className="flex items-center gap-3 border-b border-border px-5 py-4">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/50">
            <Settings2 aria-hidden="true" className="size-4" />
          </span>
          <div>
            <p className="font-mono text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
              Pocket Arcade
            </p>
            <h2 className="font-heading text-lg font-semibold tracking-tight">
              Settings
            </h2>
          </div>
        </div>

        <div className="flex flex-col gap-5 p-5">
          <div className="flex flex-col gap-2">
            <Label id="arcade-display-mode-label">Display mode</Label>
            <ToggleGroup
              aria-labelledby="arcade-display-mode-label"
              value={[displayMode]}
              onValueChange={(values) => {
                const next = values[0]
                if (next === "windowed" || next === "fullscreen") {
                  onDisplayModeChange(next)
                }
              }}
              className="grid w-full grid-cols-2 gap-2"
            >
              <ToggleGroupItem
                value="windowed"
                variant="outline"
                className="w-full gap-2 aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
              >
                <Minimize2 aria-hidden="true" />
                Windowed
              </ToggleGroupItem>
              <ToggleGroupItem
                value="fullscreen"
                variant="outline"
                className="w-full gap-2 aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
              >
                <Maximize2 aria-hidden="true" />
                Full screen
              </ToggleGroupItem>
            </ToggleGroup>
            <p className="text-xs text-muted-foreground">
              Full screen is the default. Windowed keeps the arcade inside the
              Game Library window.
            </p>
            {!fullscreenSupported ? (
              <p className="text-xs text-muted-foreground">
                Native full screen is not available in this browser, so the
                arcade stays in its windowed overlay.
              </p>
            ) : null}
          </div>

          <Separator />

          <div className="flex items-center justify-between gap-4 rounded-lg border border-border/60 bg-muted/20 p-3">
            <div className="flex flex-col gap-0.5">
              <Label htmlFor="arcade-animations" className="text-sm">
                Animations
              </Label>
              <p
                id="arcade-animations-description"
                className="text-xs text-muted-foreground"
              >
                Play menu, card, and game transition motion. System
                reduced-motion still turns animations off.
              </p>
            </div>
            <Switch
              id="arcade-animations"
              checked={animations}
              onCheckedChange={onAnimationsChange}
              aria-describedby="arcade-animations-description"
            />
          </div>
        </div>
      </Card>
    </div>
  )
}
