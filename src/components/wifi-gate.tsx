import type { ReactNode } from "react"

import { useWifiConnected } from "@/hooks/use-wifi-connected"
import { getAppDefinition, type AppId } from "@/lib/window/apps"

type WifiGateProps = {
  appId: AppId
  fallback: ReactNode
  children: ReactNode
}

function ConnectedWifiGate({
  fallback,
  children,
}: Omit<WifiGateProps, "appId">) {
  const connected = useWifiConnected()
  return <>{connected ? children : fallback}</>
}

/**
 * App-level Wi-Fi restriction gate. Apps declaring `needWifi` render children
 * only while connected and otherwise delegate to the caller-provided offline
 * view, keeping each app's error UI independent.
 */
export function WifiGate({ appId, fallback, children }: WifiGateProps) {
  const app = getAppDefinition(appId)
  if (!app?.needWifi) return <>{children}</>
  return <ConnectedWifiGate fallback={fallback}>{children}</ConnectedWifiGate>
}
