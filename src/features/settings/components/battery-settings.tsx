import { Info } from "lucide-react"

import { BatteryIcon } from "@/components/battery-icon"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { SettingsSection } from "@/features/settings/components/settings-section"
import { useBattery } from "@/hooks/use-battery"

/** Read-only battery status resolved from the browser Battery Status API. */
export function BatterySettings() {
  const battery = useBattery()

  return (
    <SettingsSection
      id="battery"
      title="Battery"
      description="Read-only battery status reported by your browser."
    >
      {battery.status === "loading" ? (
        <p role="status" className="text-xs text-muted-foreground">
          Checking battery status…
        </p>
      ) : battery.status === "unsupported" ? (
        <Alert>
          <Info aria-hidden="true" />
          <AlertTitle>Battery status unavailable</AlertTitle>
          <AlertDescription>
            Battery status is not available in this browser.
          </AlertDescription>
        </Alert>
      ) : (
        <Item variant="muted" size="sm">
          <ItemMedia variant="icon">
            <BatteryIcon battery={battery.battery} />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>
              {battery.battery.charging ? "Charging" : "Not charging"}
            </ItemTitle>
            <ItemDescription>
              Battery level reported by the browser.
            </ItemDescription>
          </ItemContent>
          <ItemActions className="text-sm font-medium tabular-nums">
            {Math.round(battery.battery.level * 100)}%
          </ItemActions>
        </Item>
      )}
    </SettingsSection>
  )
}
