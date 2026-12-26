import { WifiOff } from "lucide-react"

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

/**
 * Minimal offline fallback used only when a `needWifi` app has no registered
 * app-specific offline view. Apps should normally provide their own view.
 */
export function AppOfflineFallback({ label }: { label: string }) {
  return (
    <div className="flex h-full min-h-0 items-center justify-center bg-background p-6 text-foreground">
      <Empty className="max-w-md border border-border/70 bg-card/60">
        <EmptyHeader>
          <EmptyMedia variant="icon" className="text-rose">
            <WifiOff aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>Wi-Fi required</EmptyTitle>
          <EmptyDescription>
            {label} needs a Wi-Fi connection to open. Connect to a network from
            the Control Center, then try again.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    </div>
  )
}
