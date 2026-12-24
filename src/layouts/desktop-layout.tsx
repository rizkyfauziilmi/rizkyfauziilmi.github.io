import * as React from "react"

import { Spinner } from "@/components/ui/spinner"
import { Dock } from "@/features/dock/components/dock"
import { SettingOsd } from "@/features/osd/components/setting-osd"
import { SessionOverlay } from "@/features/session/components/screens/session-overlay"
import { useAutoLock } from "@/features/session/hooks/use-auto-lock"
import { Brightness } from "@/features/theme/components/brightness"
import { NightLight } from "@/features/theme/components/night-light"
import { TopBar } from "@/features/top-bar/components/top-bar"
import { WindowLayer } from "@/features/window-manager/components/window-layer"
import { shutdownSite } from "@/lib/session/session"
import { useSessionStore } from "@/store/session"
import type { AppWindow } from "@/store/windows"

const TerminalApp = React.lazy(() =>
  import("@/features/terminal/components/terminal-app").then((module) => ({
    default: module.TerminalApp,
  }))
)

const BrowserApp = React.lazy(() =>
  import("@/features/browser/components/shell/browser-app").then((module) => ({
    default: module.BrowserApp,
  }))
)

const CodeApp = React.lazy(() =>
  import("@/features/code/components/code-app").then((module) => ({
    default: module.CodeApp,
  }))
)

const MailApp = React.lazy(() =>
  import("@/features/mail/components/mail-app").then((module) => ({
    default: module.MailApp,
  }))
)

function appFallback(label: string) {
  return (
    <div className="flex h-full items-center justify-center gap-2 bg-inset font-mono text-xs text-muted-foreground">
      <Spinner aria-hidden="true" className="size-3.5" />
      Loading {label}...
    </div>
  )
}

/** Lazy-loads the browser, code, terminal, and mail apps; other apps have no content yet. */
function renderAppContent(win: AppWindow, focused: boolean) {
  if (win.appId === "terminal") {
    return (
      <React.Suspense fallback={appFallback("terminal")}>
        <TerminalApp windowId={win.id} focused={focused} />
      </React.Suspense>
    )
  }

  if (win.appId === "browser") {
    return (
      <React.Suspense fallback={appFallback("browser")}>
        <BrowserApp windowId={win.id} />
      </React.Suspense>
    )
  }

  if (win.appId === "code") {
    return (
      <React.Suspense fallback={appFallback("code")}>
        <CodeApp windowId={win.id} focused={focused} />
      </React.Suspense>
    )
  }

  if (win.appId === "mail") {
    return (
      <React.Suspense fallback={appFallback("mail")}>
        <MailApp />
      </React.Suspense>
    )
  }

  return null
}

/**
 * Main desktop shell composing the top bar, window layer, dock, session
 * overlays, night light, brightness, and setting OSD.
 */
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
          <WindowLayer renderApp={renderAppContent} />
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
