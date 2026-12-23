import * as React from "react"

import { BlockedPage } from "@/features/browser/components/pages/blocked-page"
import { BrowserTabStrip } from "@/features/browser/components/shell/browser-tab-strip"
import { BrowserToolbar } from "@/features/browser/components/shell/browser-toolbar"
import { KseHomePage } from "@/features/browser/components/pages/kse-home-page"
import { KseSearchPage } from "@/features/browser/components/pages/kse-search-page"
import { ProjectSitePage } from "@/features/browser/components/pages/project-site-page"
import {
  buildSearchUrl,
  EMPTY_SITE_FILTERS,
  KSE_HOME_URL,
  resolveBrowserUrl,
  type SiteFilters,
} from "@/lib/browser"
import { PROJECT_SITES } from "@/lib/projects"
import { useBrowserStore, type BrowserSession } from "@/store/browser"

type BrowserAppProps = {
  windowId: string
}

type BrowserWorkspaceProps = {
  windowId: string
  session: BrowserSession
}

export function BrowserWorkspace({ windowId, session }: BrowserWorkspaceProps) {
  const navigate = useBrowserStore((state) => state.navigate)
  const replace = useBrowserStore((state) => state.replace)
  const [reloadNonce, setReloadNonce] = React.useState(0)

  const activeTab =
    session.tabs.find((tab) => tab.id === session.activeTabId) ??
    session.tabs[0]
  if (!activeTab) {
    return <div className="h-full bg-background" />
  }

  const target = resolveBrowserUrl(activeTab.url)
  const searchPage = target.page.kind === "search" ? target.page : null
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
        onReload={() => setReloadNonce((nonce) => nonce + 1)}
      />
      <div
        key={`${activeTab.id}:${reloadNonce}`}
        className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto"
      >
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
      </div>
    </div>
  )
}

export function BrowserApp({ windowId }: BrowserAppProps) {
  const session = useBrowserStore((state) => state.sessions[windowId])
  const ensureSession = useBrowserStore((state) => state.ensureSession)

  React.useEffect(() => {
    if (!session) {
      ensureSession(windowId)
    }
  }, [ensureSession, session, windowId])

  if (!session) {
    return <div className="h-full bg-background" />
  }

  return <BrowserWorkspace windowId={windowId} session={session} />
}
