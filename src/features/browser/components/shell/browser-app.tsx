import * as React from "react"

import { BlockedPage } from "@/features/browser/components/pages/blocked-page"
import { BrowserTabStrip } from "@/features/browser/components/shell/browser-tab-strip"
import { BrowserToolbar } from "@/features/browser/components/shell/browser-toolbar"
import { KseHomePage } from "@/features/browser/components/pages/kse-home-page"
import { KseSearchPage } from "@/features/browser/components/pages/kse-search-page"
import { OfflinePage } from "@/features/browser/components/pages/offline-page"
import { ProjectSitePage } from "@/features/browser/components/pages/project-site-page"
import {
  buildSearchUrl,
  EMPTY_SITE_FILTERS,
  isSnakeQuery,
  KSE_HOME_URL,
  resolveBrowserUrl,
  type SiteFilters,
} from "@/lib/browser"
import { PROJECT_SITES } from "@/lib/projects"
import { useBrowserStore, type BrowserSession } from "@/store/browser"
import { useSettingsStore } from "@/store/settings"

type BrowserAppProps = {
  windowId: string
}

type BrowserWorkspaceProps = {
  windowId: string
  session: BrowserSession
  wifi: boolean
}

export function BrowserWorkspace({
  windowId,
  session,
  wifi,
}: BrowserWorkspaceProps) {
  const navigate = useBrowserStore((state) => state.navigate)
  const replace = useBrowserStore((state) => state.replace)
  const reloadActive = useBrowserStore((state) => state.reloadActive)
  const loads = useBrowserStore((state) => state.loads[windowId])

  const activeTab =
    session.tabs.find((tab) => tab.id === session.activeTabId) ??
    session.tabs[0]
  if (!activeTab) {
    return <div className="h-full bg-background" />
  }

  const target = resolveBrowserUrl(activeTab.url)
  const searchPage = target.page.kind === "search" ? target.page : null
  const tabLoad = loads?.[activeTab.id]
  // Each tab keeps the connectivity captured when its page loaded, so Wi-Fi changes apply only on reload or navigation.
  // Snake is the one local page allowed to open without a connection.
  const offlineAllowed =
    target.page.kind === "search" && isSnakeQuery(target.page.query)
  const online = offlineAllowed || (tabLoad?.online ?? wifi)
  const revision = tabLoad?.revision ?? 0
  const goHome = () => navigate(windowId, KSE_HOME_URL)
  const search = (query: string, filters: SiteFilters = EMPTY_SITE_FILTERS) =>
    navigate(windowId, buildSearchUrl(query, filters))
  const openSite = (url: string) => navigate(windowId, url)
  const openLucky = () => {
    const site = PROJECT_SITES[Math.floor(Math.random() * PROJECT_SITES.length)]
    openSite(site.url)
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-background text-foreground">
      <BrowserTabStrip windowId={windowId} session={session} />
      <BrowserToolbar
        windowId={windowId}
        tabId={activeTab.id}
        url={target.url}
        canGoBack={activeTab.historyIndex > 0}
        canGoForward={activeTab.historyIndex < activeTab.history.length - 1}
        onReload={() => reloadActive(windowId)}
      />
      <div
        key={`${activeTab.id}:${target.url}:${revision}`}
        className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto"
      >
        {online ? (
          <>
            {target.page.kind === "home" && (
              <KseHomePage
                onSearch={search}
                onOpenSite={openSite}
                onLucky={openLucky}
              />
            )}
            {searchPage && (
              <KseSearchPage
                key={searchPage.query}
                query={searchPage.query}
                filters={searchPage.filters}
                onHome={goHome}
                onSearch={search}
                onFilterChange={(filters) =>
                  replace(windowId, buildSearchUrl(searchPage.query, filters))
                }
                onOpenSite={openSite}
              />
            )}
            {target.page.kind === "site" && (
              <ProjectSitePage
                site={target.page.site}
                onHome={goHome}
                onNavigate={openSite}
              />
            )}
            {target.page.kind === "blocked" && (
              <BlockedPage
                attemptedUrl={target.page.attemptedUrl}
                onHome={goHome}
                onSearch={search}
              />
            )}
          </>
        ) : (
          <OfflinePage />
        )}
      </div>
    </div>
  )
}

export function BrowserApp({ windowId }: BrowserAppProps) {
  const session = useBrowserStore((state) => state.sessions[windowId])
  const ensureSession = useBrowserStore((state) => state.ensureSession)
  const ensureLoads = useBrowserStore((state) => state.ensureLoads)
  const wifi = useSettingsStore((state) => state.wifi)

  React.useEffect(() => {
    if (!session) {
      ensureSession(windowId)
    }
  }, [ensureSession, session, windowId])

  React.useEffect(() => {
    if (session) {
      ensureLoads(windowId)
    }
  }, [ensureLoads, session, windowId])

  if (!session) {
    return <div className="h-full bg-background" />
  }

  return <BrowserWorkspace windowId={windowId} session={session} wifi={wifi} />
}
