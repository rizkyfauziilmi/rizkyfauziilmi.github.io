import { create } from "zustand"
import { persist } from "zustand/middleware"

import { KSE_HOME_URL } from "@/lib/browser/browser"
import { getConnectedWifiNetworkId } from "@/lib/system/network"
import { useSettingsStore } from "@/store/settings"
import { createPersistStorage } from "@/store/storage"

const HISTORY_LIMIT = 50
const PAGE_CACHE_LIMIT = 200

/** A browser tab with capped back/forward history. */
export type BrowserTab = {
  id: string
  url: string
  pinned: boolean
  history: string[]
  historyIndex: number
}

/** Persisted tabs for one browser window. */
export type BrowserSession = {
  tabs: BrowserTab[]
  activeTabId: string
}

/**
 * Transient load snapshot captured when a tab starts loading.
 * Keeping the captured network/revision prevents Wi-Fi changes from swapping
 * already-rendered content until the next navigation or reload.
 */
export type TabLoad = {
  networkId: string | null
  revision: number
}

type BrowserStore = {
  sessions: Record<string, BrowserSession>
  loads: Record<string, Record<string, TabLoad>>
  visitedPages: Record<string, Record<string, true>>
  ensureSession: (windowId: string) => BrowserSession
  ensureLoads: (windowId: string) => void
  addTab: (windowId: string) => void
  closeTab: (windowId: string, tabId: string) => void
  selectTab: (windowId: string, tabId: string) => void
  togglePin: (windowId: string, tabId: string) => void
  navigate: (windowId: string, url: string) => void
  replace: (windowId: string, url: string) => void
  goBack: (windowId: string) => void
  goForward: (windowId: string) => void
  reloadActive: (windowId: string) => void
  markPageVisited: (windowId: string, url: string) => void
  removeSessions: (windowIds: string[]) => void
  reset: () => void
}

type PersistedBrowser = Pick<BrowserStore, "sessions">

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function uniqueTabId(base: string, used: Set<string>): string {
  if (!used.has(base)) return base
  let suffix = 2
  while (used.has(`${base}-${suffix}`)) suffix += 1
  return `${base}-${suffix}`
}

function normalizePersistedTab(
  value: unknown,
  index: number,
  usedIds: Set<string>
): BrowserTab | null {
  if (!isRecord(value)) return null
  const hasTabData =
    (typeof value.id === "string" && value.id.trim().length > 0) ||
    (typeof value.url === "string" && value.url.trim().length > 0) ||
    Array.isArray(value.history)
  if (!hasTabData) return null
  const baseId =
    typeof value.id === "string" && value.id.trim()
      ? value.id.trim()
      : `tab-${index + 1}`
  const id = uniqueTabId(baseId, usedIds)
  const history = Array.isArray(value.history)
    ? value.history.filter(
        (entry): entry is string =>
          typeof entry === "string" && entry.trim().length > 0
      )
    : []
  const url =
    typeof value.url === "string" && value.url.trim().length > 0
      ? value.url
      : (history[0] ?? KSE_HOME_URL)
  const entries = history.length > 0 ? history : [url]
  const rawIndex =
    typeof value.historyIndex === "number" &&
    Number.isInteger(value.historyIndex)
      ? value.historyIndex
      : entries.length - 1
  const historyIndex = Math.min(entries.length - 1, Math.max(0, rawIndex))
  return {
    id,
    url,
    pinned: value.pinned === true,
    history: entries,
    historyIndex,
  }
}

function normalizeBrowserSessions(
  value: unknown
): Record<string, BrowserSession> {
  if (!isRecord(value)) return {}
  const sessions: Record<string, BrowserSession> = {}
  for (const [windowId, rawSession] of Object.entries(value)) {
    if (!isRecord(rawSession) || !Array.isArray(rawSession.tabs)) continue
    const usedIds = new Set<string>()
    const tabs: BrowserTab[] = []
    for (let index = 0; index < rawSession.tabs.length; index += 1) {
      const tab = normalizePersistedTab(rawSession.tabs[index], index, usedIds)
      if (!tab) continue
      usedIds.add(tab.id)
      tabs.push(tab)
    }
    if (tabs.length === 0) continue
    const activeTabId =
      typeof rawSession.activeTabId === "string" &&
      usedIds.has(rawSession.activeTabId)
        ? rawSession.activeTabId
        : tabs[0].id
    sessions[windowId] = { tabs, activeTabId }
  }
  return sessions
}

function createTab(id: string): BrowserTab {
  return {
    id,
    url: KSE_HOME_URL,
    pinned: false,
    history: [KSE_HOME_URL],
    historyIndex: 0,
  }
}

function createSession(): BrowserSession {
  const tab = createTab("tab-1")
  return { tabs: [tab], activeTabId: tab.id }
}

function nextTabNumber(tabs: BrowserTab[]): number {
  const maxId = tabs.reduce((max, tab) => {
    const match = /^tab-(\d+)$/.exec(tab.id)
    return match ? Math.max(max, Number(match[1])) : max
  }, 0)
  return maxId + 1
}

function currentNetworkId(): string | null {
  return getConnectedWifiNetworkId(useSettingsStore.getState())
}

function nextLoad(
  previous: TabLoad | undefined,
  networkId: string | null
): TabLoad {
  return { networkId, revision: (previous?.revision ?? 0) + 1 }
}

function withTabLoad(
  loads: BrowserStore["loads"],
  windowId: string,
  tabId: string,
  load: TabLoad
): BrowserStore["loads"] {
  const windowLoads = loads[windowId] ?? {}
  return { ...loads, [windowId]: { ...windowLoads, [tabId]: load } }
}

function withTabUnloaded(
  loads: BrowserStore["loads"],
  windowId: string,
  tabId: string
): BrowserStore["loads"] {
  const windowLoads = loads[windowId]
  if (!windowLoads || !(tabId in windowLoads)) return loads
  const next = { ...windowLoads }
  delete next[tabId]
  return { ...loads, [windowId]: next }
}

function withHistoryLoad(
  loads: BrowserStore["loads"],
  windowId: string,
  session: BrowserSession
): BrowserStore["loads"] {
  const tab = getActiveTab(session)
  if (!tab) return loads
  const previous = loads[windowId]?.[tab.id]
  return withTabLoad(
    loads,
    windowId,
    tab.id,
    nextLoad(previous, currentNetworkId())
  )
}

function getActiveTab(session: BrowserSession): BrowserTab | undefined {
  return (
    session.tabs.find((tab) => tab.id === session.activeTabId) ??
    session.tabs[0]
  )
}

function replaceTab(
  session: BrowserSession,
  nextTab: BrowserTab
): BrowserSession {
  return {
    ...session,
    tabs: session.tabs.map((tab) => (tab.id === nextTab.id ? nextTab : tab)),
  }
}

function stepHistory(session: BrowserSession, delta: -1 | 1): BrowserSession {
  const current = getActiveTab(session)
  if (!current) return session
  const nextIndex = current.historyIndex + delta
  const nextUrl = current.history[nextIndex]
  if (nextUrl === undefined) return session
  return replaceTab(session, {
    ...current,
    url: nextUrl,
    historyIndex: nextIndex,
  })
}

/**
 * Persists browser sessions only; per-tab loads and the visited-page cache are
 * transient. Window close/reset removes all three for affected windows.
 */
export const useBrowserStore = create<BrowserStore>()(
  persist(
    (set, get) => ({
      sessions: {},
      loads: {},
      visitedPages: {},

      ensureSession: (windowId) => {
        const existing = get().sessions[windowId]
        if (existing) return existing
        const session = createSession()
        const load = { networkId: currentNetworkId(), revision: 0 }
        set((state) => ({
          sessions: { ...state.sessions, [windowId]: session },
          loads: {
            ...state.loads,
            [windowId]: { [session.activeTabId]: load },
          },
        }))
        return session
      },

      ensureLoads: (windowId) =>
        set((state) => {
          const session = state.sessions[windowId]
          if (!session) return state
          const existing = state.loads[windowId] ?? {}
          const networkId = currentNetworkId()
          let changed = false
          const next = { ...existing }
          for (const tab of session.tabs) {
            if (!next[tab.id]) {
              next[tab.id] = { networkId, revision: 0 }
              changed = true
            }
          }
          if (!changed) return state
          return { loads: { ...state.loads, [windowId]: next } }
        }),

      addTab: (windowId) => {
        const session = get().ensureSession(windowId)
        const tab = createTab(`tab-${nextTabNumber(session.tabs)}`)
        const load = { networkId: currentNetworkId(), revision: 0 }
        set((state) => ({
          sessions: {
            ...state.sessions,
            [windowId]: {
              tabs: [...session.tabs, tab],
              activeTabId: tab.id,
            },
          },
          loads: {
            ...state.loads,
            [windowId]: {
              ...(state.loads[windowId] ?? {}),
              [tab.id]: load,
            },
          },
        }))
      },

      closeTab: (windowId, tabId) =>
        set((state) => {
          const session = state.sessions[windowId]
          if (!session) return state
          const index = session.tabs.findIndex((tab) => tab.id === tabId)
          const target = session.tabs[index]
          if (!target || target.pinned || session.tabs.length <= 1) {
            return state
          }
          const tabs = session.tabs.filter((tab) => tab.id !== tabId)
          const activeTabId =
            session.activeTabId === tabId
              ? tabs[Math.min(index, tabs.length - 1)].id
              : session.activeTabId
          return {
            sessions: {
              ...state.sessions,
              [windowId]: { tabs, activeTabId },
            },
            loads: withTabUnloaded(state.loads, windowId, tabId),
          }
        }),

      selectTab: (windowId, tabId) =>
        set((state) => {
          const session = state.sessions[windowId]
          if (!session || !session.tabs.some((tab) => tab.id === tabId)) {
            return state
          }
          if (session.activeTabId === tabId) return state
          return {
            sessions: {
              ...state.sessions,
              [windowId]: { ...session, activeTabId: tabId },
            },
          }
        }),

      togglePin: (windowId, tabId) =>
        set((state) => {
          const session = state.sessions[windowId]
          const target = session?.tabs.find((tab) => tab.id === tabId)
          if (!session || !target) return state
          const remaining = session.tabs.filter((tab) => tab.id !== tabId)
          // Both insert positions equal the current pinned count: pinning lands after the pinned group, unpinning lands before the regular group.
          const insertAt = remaining.filter((tab) => tab.pinned).length
          remaining.splice(insertAt, 0, { ...target, pinned: !target.pinned })
          return {
            sessions: {
              ...state.sessions,
              [windowId]: { ...session, tabs: remaining },
            },
          }
        }),

      navigate: (windowId, url) =>
        set((state) => {
          const session = state.sessions[windowId]
          if (!session) return state
          const current = getActiveTab(session)
          if (!current || current.url === url) return state
          // Navigating drops forward entries and keeps history bounded.
          const history = [
            ...current.history.slice(0, current.historyIndex + 1),
            url,
          ].slice(-HISTORY_LIMIT)
          const next = replaceTab(session, {
            ...current,
            url,
            history,
            historyIndex: history.length - 1,
          })
          return {
            sessions: { ...state.sessions, [windowId]: next },
            loads: withHistoryLoad(state.loads, windowId, next),
          }
        }),

      replace: (windowId, url) =>
        set((state) => {
          const session = state.sessions[windowId]
          if (!session) return state
          const current = getActiveTab(session)
          if (!current || current.url === url) return state
          const history = [...current.history]
          history[current.historyIndex] = url
          const next = replaceTab(session, { ...current, url, history })
          const previous = state.loads[windowId]?.[current.id]
          return {
            sessions: { ...state.sessions, [windowId]: next },
            loads: withTabLoad(
              state.loads,
              windowId,
              current.id,
              nextLoad(previous, currentNetworkId())
            ),
          }
        }),

      goBack: (windowId) =>
        set((state) => {
          const session = state.sessions[windowId]
          if (!session) return state
          const next = stepHistory(session, -1)
          if (next === session) return state
          return {
            sessions: { ...state.sessions, [windowId]: next },
            loads: withHistoryLoad(state.loads, windowId, next),
          }
        }),

      goForward: (windowId) =>
        set((state) => {
          const session = state.sessions[windowId]
          if (!session) return state
          const next = stepHistory(session, 1)
          if (next === session) return state
          return {
            sessions: { ...state.sessions, [windowId]: next },
            loads: withHistoryLoad(state.loads, windowId, next),
          }
        }),

      reloadActive: (windowId) =>
        set((state) => {
          const session = state.sessions[windowId]
          const tab = session && getActiveTab(session)
          if (!tab) return state
          const previous = state.loads[windowId]?.[tab.id]
          return {
            loads: withTabLoad(
              state.loads,
              windowId,
              tab.id,
              nextLoad(previous, currentNetworkId())
            ),
          }
        }),

      markPageVisited: (windowId, url) =>
        set((state) => {
          const pages = state.visitedPages[windowId] ?? {}
          if (pages[url]) return state
          const recentUrls = [...Object.keys(pages), url].slice(
            -PAGE_CACHE_LIMIT
          )
          return {
            visitedPages: {
              ...state.visitedPages,
              [windowId]: Object.fromEntries(
                recentUrls.map((visitedUrl) => [visitedUrl, true as const])
              ),
            },
          }
        }),

      removeSessions: (windowIds) =>
        set((state) => {
          if (windowIds.length === 0) return state
          const sessions = { ...state.sessions }
          const loads = { ...state.loads }
          const visitedPages = { ...state.visitedPages }
          let changed = false
          for (const windowId of windowIds) {
            if (windowId in sessions) {
              delete sessions[windowId]
              changed = true
            }
            if (windowId in loads) {
              delete loads[windowId]
              changed = true
            }
            if (windowId in visitedPages) {
              delete visitedPages[windowId]
              changed = true
            }
          }
          return changed ? { sessions, loads, visitedPages } : state
        }),

      reset: () => set({ sessions: {}, loads: {}, visitedPages: {} }),
    }),
    {
      name: "browser",
      storage: createPersistStorage<PersistedBrowser>(),
      version: 1,
      migrate: (persistedState): PersistedBrowser => ({
        sessions: isRecord(persistedState)
          ? normalizeBrowserSessions(persistedState.sessions)
          : {},
      }),
      merge: (persistedState, currentState): BrowserStore => ({
        ...currentState,
        sessions: isRecord(persistedState)
          ? normalizeBrowserSessions(persistedState.sessions)
          : {},
      }),
      // Loads and visitedPages are runtime caches, so only sessions persist.
      partialize: ({ sessions }): PersistedBrowser => ({ sessions }),
    }
  )
)
