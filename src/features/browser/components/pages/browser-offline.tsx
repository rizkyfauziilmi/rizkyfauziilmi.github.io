import * as React from "react"

import { BrowserWorkspace } from "@/features/browser/components/shell/browser-app"
import { useBrowserStore } from "@/store/browser"

/**
 * Browser-specific offline view for the app-level Wi-Fi gate. Keeps the tab
 * strip, toolbar, and KSE offline ErrorPage (including Snake) visible.
 */
export function BrowserOffline({ windowId }: { windowId: string }) {
  const session = useBrowserStore((state) => state.sessions[windowId])
  const ensureSession = useBrowserStore((state) => state.ensureSession)
  const ensureLoads = useBrowserStore((state) => state.ensureLoads)

  React.useEffect(() => {
    if (!session) {
      ensureSession(windowId)
      return
    }
    ensureLoads(windowId)
  }, [ensureLoads, ensureSession, session, windowId])

  if (!session) {
    return <div className="h-full bg-background" />
  }

  return (
    <BrowserWorkspace
      windowId={windowId}
      session={session}
      networkId={null}
      forceOffline
    />
  )
}
