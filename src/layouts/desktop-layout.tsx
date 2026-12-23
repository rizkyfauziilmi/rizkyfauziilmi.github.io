import * as React from "react"

import { Dock } from "@/features/dock/components/dock"
import { SettingOsd } from "@/features/osd/components/setting-osd"
import { SessionOverlay } from "@/features/session/components/session-overlay"
import { useAutoLock } from "@/features/session/hooks/use-auto-lock"
import { Brightness } from "@/features/theme/components/brightness"
import { NightLight } from "@/features/theme/components/night-light"
import { TopBar } from "@/features/top-bar/components/top-bar"
import { WindowLayer } from "@/features/window-manager/components/window-layer"
import { shutdownSite } from "@/lib/session"
import { useSessionStore } from "@/store/session"

export function DesktopLayout() {
  const screen = useSessionStore((state) => state.screen)
  const isDesktop = screen === "desktop"

  useAutoLock()

  React.useEffect(() => {
    if (screen === "shutdown") {
      shutdownSite()
    }
  }, [screen])

  return (
    <div className="flex h-svh w-full flex-col overflow-hidden bg-background bg-[image:var(--wallpaper)] bg-cover bg-center p-2 text-foreground sm:p-3">
      <div
        className="flex h-full w-full flex-col gap-2"
        inert={!isDesktop}
        aria-hidden={!isDesktop}
      >
        <TopBar />
        <main className="relative min-h-0 flex-1 overflow-hidden">
          <WindowLayer />
        </main>
        <Dock />
      </div>
      <SessionOverlay />
      <NightLight />
      <Brightness />
      <SettingOsd />
    </div>
  )
}
