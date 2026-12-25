import * as React from "react"

import { Spinner } from "@/components/ui/spinner"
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

function appFallback(label: string) {
  return (
    <div className="flex h-full items-center justify-center gap-2 bg-inset font-mono text-xs text-muted-foreground">
      <Spinner aria-hidden="true" className="size-3.5" />
      Loading {label}...
    </div>
  )
}

/** Lazy-loads the browser, code, terminal, library, mail, and music apps; other apps have no content yet. */
export function renderAppContent(win: AppWindow, focused: boolean) {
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

  if (win.appId === "library") {
    return (
      <React.Suspense fallback={appFallback("library")}>
        <LibraryApp windowId={win.id} />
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

  if (win.appId === "music") {
    return (
      <React.Suspense fallback={appFallback("music")}>
        <MusicApp />
      </React.Suspense>
    )
  }

  return null
}
