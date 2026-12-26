import * as React from "react"

import { Spinner } from "@/components/ui/spinner"
import { ErrorPage } from "@/features/browser/components/pages/error-page"
import { BrowserTabStrip } from "@/features/browser/components/shell/browser-tab-strip"
import { BrowserToolbar } from "@/features/browser/components/shell/browser-toolbar"
import { KseHomePage } from "@/features/browser/components/pages/kse-home-page"
import { KseSearchPage } from "@/features/browser/components/pages/kse-search-page"
import { ProjectSitePage } from "@/features/browser/components/pages/project-site-page"
import { useSyntheticLoad } from "@/features/browser/hooks/use-synthetic-load"
import {
  buildSearchUrl,
  EMPTY_SITE_FILTERS,
  KSE_HOME_URL,
  resolveBrowserUrl,
  type SiteFilters,
} from "@/lib/browser/browser"
import { getConnectedWifiNetworkId, getWifiLatency } from "@/lib/system/network"
import { PROJECT_SITES } from "@/lib/browser/projects"
import { useBrowserStore, type BrowserSession } from "@/store/browser"
import { useSettingsStore } from "@/store/settings"

type BrowserAppProps = {
  windowId: string
}

type BrowserWorkspaceProps = {
  windowId: string
  session: BrowserSession
  networkId: string | null
  /** Forces the offline page regardless of captured per-tab network snapshots. */
  forceOffline?: boolean
}

/**
 * Renders the active tab's local page, tab strip, and toolbar from an explicit
 * browser session. Simulates latency per uncached page using the tab's captured
 * network snapshot.
 */
export function BrowserWorkspace({
  windowId,
  session,
  networkId,
  forceOffline = false,
}: BrowserWorkspaceProps) {
  const navigate = useBrowserStore((state) => state.navigate)
  const replace = useBrowserStore((state) => state.replace)
  const reloadActive = useBrowserStore((state) => state.reloadActive)
  const loads = useBrowserStore((state) => state.loads[windowId])

  const activeTab =
    session.tabs.find((tab) => tab.id === session.activeTabId) ??
    session.tabs[0]
  const target = resolveBrowserUrl(activeTab?.url ?? KSE_HOME_URL)
  const searchPage = target.page.kind === "search" ? target.page : null
  const tabLoad = activeTab ? loads?.[activeTab.id] : undefined
  // Each tab keeps the network captured when its page loaded, so Wi-Fi changes apply only on reload or navigation.
  const tabNetworkId = tabLoad ? tabLoad.networkId : networkId
  const online = !forceOffline && tabNetworkId !== null
  const revision = tabLoad?.revision ?? 0
  const pageCached = useBrowserStore((state) =>
    Boolean(state.visitedPages[windowId]?.[target.url])
  )
  const delayMs =
    !forceOffline && !pageCached && online ? getWifiLatency(tabNetworkId) : 0
  const loading = useSyntheticLoad(
    `${activeTab?.id ?? ""}:${target.url}:${revision}:${tabNetworkId ?? "offline"}`,
    delayMs,
    () => useBrowserStore.getState().markPageVisited(windowId, target.url)
  )

  const goHome = React.useCallback(
    () => navigate(windowId, KSE_HOME_URL),
    [navigate, windowId]
  )
  const search = React.useCallback(
    (query: string, filters: SiteFilters = EMPTY_SITE_FILTERS) =>
      navigate(windowId, buildSearchUrl(query, filters)),
    [navigate, windowId]
  )
  const openSite = React.useCallback(
    (url: string) => navigate(windowId, url),
    [navigate, windowId]
  )
  const openLucky = React.useCallback(() => {
    const site = PROJECT_SITES[Math.floor(Math.random() * PROJECT_SITES.length)]
    openSite(site.url)
  }, [openSite])

  if (!activeTab) {
    return <div className="h-full bg-background" />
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
        {loading ? (
          <div className="flex h-full min-h-64 items-center justify-center">
            <Spinner className="size-5 text-muted-foreground" />
          </div>
        ) : online ? (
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
            {target.page.kind === "not-found" && (
              <ErrorPage
                kind="not-found"
                attemptedUrl={target.page.attemptedUrl}
                onHome={goHome}
                onSearch={search}
              />
            )}
            {target.page.kind === "blocked" && (
              <ErrorPage
                kind="blocked"
                attemptedUrl={target.page.attemptedUrl}
                onHome={goHome}
                onSearch={search}
              />
            )}
          </>
        ) : (
          <ErrorPage kind="offline" />
        )}
      </div>
    </div>
  )
}

/** Connects a browser window to the store, ensuring a session exists before rendering. */
export function BrowserApp({ windowId }: BrowserAppProps) {
  const session = useBrowserStore((state) => state.sessions[windowId])
  const ensureSession = useBrowserStore((state) => state.ensureSession)
  const ensureLoads = useBrowserStore((state) => state.ensureLoads)
  const networkId = useSettingsStore(getConnectedWifiNetworkId)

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
      networkId={networkId}
    />
  )
}
