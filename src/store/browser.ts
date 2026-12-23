import { create } from "zustand"
import { persist } from "zustand/middleware"

import { KSE_HOME_URL } from "@/lib/browser"
import { createPersistStorage } from "@/store/storage"

const HISTORY_LIMIT = 50

export type BrowserTab = {
  id: string
  url: string
  pinned: boolean
  history: string[]
  historyIndex: number
}

export type BrowserSession = {
  tabs: BrowserTab[]
  activeTabId: string
}

type BrowserStore = {
  sessions: Record<string, BrowserSession>
  ensureSession: (windowId: string) => BrowserSession
  addTab: (windowId: string) => void
  closeTab: (windowId: string, tabId: string) => void
  selectTab: (windowId: string, tabId: string) => void
  togglePin: (windowId: string, tabId: string) => void
  navigate: (windowId: string, url: string) => void
  replace: (windowId: string, url: string) => void
  goBack: (windowId: string) => void
  goForward: (windowId: string) => void
  removeSessions: (windowIds: string[]) => void
  reset: () => void
}

type PersistedBrowser = Pick<BrowserStore, "sessions">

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

export const useBrowserStore = create<BrowserStore>()(
  persist(
    (set, get) => ({
      sessions: {},

      ensureSession: (windowId) => {
        const existing = get().sessions[windowId]
        if (existing) return existing
        const session = createSession()
        set((state) => ({
          sessions: { ...state.sessions, [windowId]: session },
        }))
        return session
      },

      addTab: (windowId) => {
        const session = get().ensureSession(windowId)
        const tab = createTab(`tab-${nextTabNumber(session.tabs)}`)
        set((state) => ({
          sessions: {
            ...state.sessions,
            [windowId]: {
              tabs: [...session.tabs, tab],
              activeTabId: tab.id,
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
          return {
            sessions: { ...state.sessions, [windowId]: next },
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
          }
        }),

      removeSessions: (windowIds) =>
        set((state) => {
          if (windowIds.length === 0) return state
          const sessions = { ...state.sessions }
          let changed = false
          for (const windowId of windowIds) {
            if (windowId in sessions) {
              delete sessions[windowId]
              changed = true
            }
          }
          return changed ? { sessions } : state
        }),

      reset: () => set({ sessions: {} }),
    }),
    {
      name: "browser",
      storage: createPersistStorage<PersistedBrowser>(),
      partialize: ({ sessions }): PersistedBrowser => ({ sessions }),
    }
  )
)
