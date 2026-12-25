import * as React from "react"
import { ErrorBoundary } from "react-error-boundary"
import { X } from "lucide-react"

import { ErrorFallback } from "@/components/error-fallback"
import { Spinner } from "@/components/ui/spinner"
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

const LibraryApp = React.lazy(() =>
  import("@/features/library/components/library-app").then((module) => ({
    default: module.LibraryApp,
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

function appFallback(label: string) {
  return (
    <div className="flex h-full items-center justify-center gap-2 bg-inset font-mono text-xs text-muted-foreground">
      <Spinner aria-hidden="true" className="size-3.5" />
      Loading {label}...
    </div>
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
  return (
    <AppErrorBoundary win={win}>
      <React.Suspense fallback={appFallback(label)}>{content}</React.Suspense>
    </AppErrorBoundary>
  )
}

/** Lazy-loads the browser, code, terminal, library, mail, music, and settings apps; other apps have no content yet. */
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

  if (win.appId === "library") {
    return renderAppView(win, "library", <LibraryApp windowId={win.id} />)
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

  return null
}
