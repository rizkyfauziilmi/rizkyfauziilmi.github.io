import * as React from "react"
import { ErrorBoundary } from "react-error-boundary"
import { X } from "lucide-react"

import { AppOfflineFallback } from "@/components/app-offline-fallback"
import { ErrorFallback } from "@/components/error-fallback"
import { WifiGate } from "@/components/wifi-gate"
import { Spinner } from "@/components/ui/spinner"
import { getAppDefinition, type AppId } from "@/lib/window/apps"
import { useWindowStore, type AppWindow } from "@/store/windows"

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

const FinderApp = React.lazy(() =>
  import("@/features/finder/components/finder-app").then((module) => ({
    default: module.FinderApp,
  }))
)

const LibraryApp = React.lazy(() =>
  import("@/features/library/components/library-app").then((module) => ({
    default: module.LibraryApp,
  }))
)

const GameLibraryApp = React.lazy(() =>
  import("@/features/games/components/game-library-app").then((module) => ({
    default: module.GameLibraryApp,
  }))
)

const MailApp = React.lazy(() =>
  import("@/features/mail/components/mail-app").then((module) => ({
    default: module.MailApp,
  }))
)

const MusicApp = React.lazy(() =>
  import("@/features/music/components/music-app").then((module) => ({
    default: module.MusicApp,
  }))
)

const SettingsApp = React.lazy(() =>
  import("@/features/settings/components/settings-app").then((module) => ({
    default: module.SettingsApp,
  }))
)

const ViewerApp = React.lazy(() =>
  import("@/features/viewer/components/viewer-app").then((module) => ({
    default: module.ViewerApp,
  }))
)

const BrowserOffline = React.lazy(() =>
  import("@/features/browser/components/pages/browser-offline").then(
    (module) => ({
      default: module.BrowserOffline,
    })
  )
)

const LibraryOffline = React.lazy(() =>
  import("@/features/library/components/library-offline").then((module) => ({
    default: module.LibraryOffline,
  }))
)

const MusicOffline = React.lazy(() =>
  import("@/features/music/components/music-offline").then((module) => ({
    default: module.MusicOffline,
  }))
)

const GamesOffline = React.lazy(() =>
  import("@/features/games/components/games-offline").then((module) => ({
    default: module.GamesOffline,
  }))
)

type AppOfflineProps = {
  windowId: string
}

const APP_OFFLINE_VIEWS: Partial<
  Record<AppId, React.LazyExoticComponent<React.ComponentType<AppOfflineProps>>>
> = {
  browser: BrowserOffline,
  library: LibraryOffline,
  games: GamesOffline,
  music: MusicOffline,
}

function appFallback(label: string) {
  return (
    <div className="flex h-full items-center justify-center gap-2 bg-inset font-mono text-xs text-muted-foreground">
      <Spinner aria-hidden="true" className="size-3.5" />
      Loading {label}...
    </div>
  )
}

function offlineFallback() {
  return (
    <div className="flex h-full items-center justify-center bg-background">
      <Spinner aria-hidden="true" className="size-4 text-muted-foreground" />
    </div>
  )
}

function renderOfflineView(win: AppWindow, label: string) {
  const OfflineView = APP_OFFLINE_VIEWS[win.appId]
  if (!OfflineView) return <AppOfflineFallback label={label} />
  return (
    <React.Suspense fallback={offlineFallback()}>
      <OfflineView windowId={win.id} />
    </React.Suspense>
  )
}

type AppErrorBoundaryProps = {
  win: AppWindow
  children: React.ReactNode
}

function AppErrorBoundary({ win, children }: AppErrorBoundaryProps) {
  const closeWindow = useWindowStore((state) => state.closeWindow)

  return (
    <ErrorBoundary
      resetKeys={[win.id, win.appId]}
      onError={(error, info) => {
        console.error(`[${win.appId}] render error`, error, info.componentStack)
      }}
      fallbackRender={({ error, resetErrorBoundary }) => (
        <ErrorFallback
          title={`${win.title} crashed`}
          error={error}
          onRetry={resetErrorBoundary}
          action={{
            label: "Close window",
            icon: <X />,
            onClick: () => closeWindow(win.id),
          }}
        />
      )}
    >
      {children}
    </ErrorBoundary>
  )
}

function renderAppView(
  win: AppWindow,
  label: string,
  content: React.ReactNode
) {
  const app = getAppDefinition(win.appId)
  const view = (
    <React.Suspense fallback={appFallback(label)}>{content}</React.Suspense>
  )

  return (
    <AppErrorBoundary win={win}>
      {app?.needWifi ? (
        <WifiGate
          appId={win.appId}
          fallback={renderOfflineView(win, app.label)}
        >
          {view}
        </WifiGate>
      ) : (
        view
      )}
    </AppErrorBoundary>
  )
}

/** Lazy-loads every app with window content; other apps have no content yet. */
export function renderAppContent(win: AppWindow, focused: boolean) {
  if (win.appId === "terminal") {
    return renderAppView(
      win,
      "terminal",
      <TerminalApp windowId={win.id} focused={focused} />
    )
  }

  if (win.appId === "browser") {
    return renderAppView(win, "browser", <BrowserApp windowId={win.id} />)
  }

  if (win.appId === "code") {
    return renderAppView(
      win,
      "code",
      <CodeApp windowId={win.id} focused={focused} />
    )
  }

  if (win.appId === "finder") {
    return renderAppView(win, "finder", <FinderApp windowId={win.id} />)
  }

  if (win.appId === "library") {
    return renderAppView(win, "library", <LibraryApp windowId={win.id} />)
  }

  if (win.appId === "games") {
    return renderAppView(win, "games", <GameLibraryApp />)
  }

  if (win.appId === "mail") {
    return renderAppView(win, "mail", <MailApp />)
  }

  if (win.appId === "music") {
    return renderAppView(win, "music", <MusicApp />)
  }

  if (win.appId === "settings") {
    return renderAppView(win, "settings", <SettingsApp />)
  }

  if (win.appId === "viewer") {
    return renderAppView(win, "viewer", <ViewerApp windowId={win.id} />)
  }

  return null
}
