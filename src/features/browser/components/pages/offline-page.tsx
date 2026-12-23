import { WifiOff } from "lucide-react"

import { KseLogo } from "@/features/browser/components/shared/kse-logo"
import { WIFI_NETWORK_NAME } from "@/lib/network"

export function OfflinePage() {
  return (
    <div className="flex min-h-full flex-col items-center justify-center bg-background px-6 py-10 text-center">
      <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5">
        <WifiOff aria-hidden="true" className="size-3.5 text-rose" />
        <span className="font-mono text-[10px] tracking-[0.2em] text-muted-foreground uppercase">
          KSE network offline
        </span>
      </div>

      <KseLogo size="lg" className="mt-6" />
      <h1 className="mt-5 font-heading text-2xl font-semibold tracking-tight">
        No internet connection.
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        Wi-Fi is turned off. Turn it on in Control Center, then reload or open a
        new URL to reconnect to{" "}
        <span className="font-medium text-foreground">{WIFI_NETWORK_NAME}</span>
        .
      </p>

      <div className="mt-5 w-full max-w-sm rounded-xl border border-border bg-inset px-4 py-3 text-left">
        <p className="font-mono text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
          Saved network
        </p>
        <p className="mt-1 text-sm font-medium">{WIFI_NETWORK_NAME}</p>
        <p className="mt-2 font-mono text-[11px] text-rose">
          ERR_INTERNET_DISCONNECTED
        </p>
      </div>
    </div>
  )
}
