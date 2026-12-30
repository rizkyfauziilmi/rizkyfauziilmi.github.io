import { create } from "zustand"
import { persist } from "zustand/middleware"

import { findNode, HOME_PATH, readdir } from "@/lib/filesystem/filesystem"
import { dirname } from "@/lib/filesystem/path"
import { createPersistStorage } from "@/store/storage"

/** Layout style used by one Finder window. */
export type FinderViewMode = "grid" | "list"

/** Persisted per-window Finder location, navigation history, selection, and view mode. */
export type FinderSession = {
  path: string
  history: string[]
  historyIndex: number
  selection: string | null
  viewMode: FinderViewMode
}

type FinderStore = {
  sessions: Record<string, FinderSession>
  ensureSession: (windowId: string, path?: string) => FinderSession
  navigate: (windowId: string, target: string) => boolean
  back: (windowId: string) => void
  forward: (windowId: string) => void
  up: (windowId: string) => void
  setSelection: (windowId: string, selection: string | null) => void
  setViewMode: (windowId: string, viewMode: FinderViewMode) => void
  removeSessions: (windowIds: string[]) => void
  reset: () => void
}

type PersistedFinder = Pick<FinderStore, "sessions">

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function resolveDirectory(
  value: unknown,
  cwd: string = HOME_PATH
): string | null {
  if (typeof value !== "string") return null
  try {
    const node = findNode(value, cwd)
    return node?.kind === "directory" ? node.path : null
  } catch {
    return null
  }
}

function createSession(path?: string): FinderSession {
  const resolved = resolveDirectory(path) ?? HOME_PATH
  return {
    path: resolved,
    history: [resolved],
    historyIndex: 0,
    selection: null,
    viewMode: "grid",
  }
}

function normalizeFinderSession(value: unknown): FinderSession | null {
  if (!isRecord(value)) return null
  const path = resolveDirectory(value.path) ?? HOME_PATH
  let history = Array.isArray(value.history)
    ? value.history
        .map((entry) => resolveDirectory(entry))
        .filter((entry): entry is string => entry !== null)
    : []
  let historyIndex =
    typeof value.historyIndex === "number" &&
    Number.isInteger(value.historyIndex)
      ? value.historyIndex
      : -1
  if (
    history.length === 0 ||
    historyIndex < 0 ||
    historyIndex >= history.length ||
    history[historyIndex] !== path
  ) {
    history = [path]
    historyIndex = 0
  }
  const selection =
    typeof value.selection === "string" &&
    readdir(path).some((node) => node.path === value.selection)
      ? value.selection
      : null
  const viewMode: FinderViewMode = value.viewMode === "list" ? "list" : "grid"
  return { path, history, historyIndex, selection, viewMode }
}

function normalizeFinderSessions(
  value: unknown
): Record<string, FinderSession> {
  if (!isRecord(value)) return {}
  const sessions: Record<string, FinderSession> = {}
  for (const [windowId, rawSession] of Object.entries(value)) {
    const normalized = normalizeFinderSession(rawSession)
    if (normalized) sessions[windowId] = normalized
  }
  return sessions
}

function sameSession(a: FinderSession, b: FinderSession) {
  return JSON.stringify(a) === JSON.stringify(b)
}

function updateSession(
  sessions: Record<string, FinderSession>,
  windowId: string,
  update: (current: FinderSession) => FinderSession
) {
  const current = sessions[windowId]
  if (!current) return null
  const next = update(current)
  if (next === current) return null
  return { sessions: { ...sessions, [windowId]: next } }
}

/**
 * Persists the folder, navigation history, selection, and grid/list view per
 * Finder window. Sessions normalize to valid directories on rehydration and are
 * removed when their window closes or the desktop resets.
 */
export const useFinderStore = create<FinderStore>()(
  persist(
    (set, get) => ({
      sessions: {},

      ensureSession: (windowId, path) => {
        const existing = get().sessions[windowId]
        if (existing) {
          const normalized = normalizeFinderSession(existing) as FinderSession
          if (!sameSession(existing, normalized)) {
            set((state) => ({
              sessions: { ...state.sessions, [windowId]: normalized },
            }))
            return normalized
          }
          return existing
        }
        const session = createSession(path)
        set((state) => ({
          sessions: { ...state.sessions, [windowId]: session },
        }))
        return session
      },

      navigate: (windowId, target) => {
        const current = get().sessions[windowId]
        if (!current) return false
        const path = resolveDirectory(target, current.path)
        if (!path) return false
        if (path === current.path) {
          if (current.selection !== null) {
            set((state) => ({
              sessions: {
                ...state.sessions,
                [windowId]: { ...current, selection: null },
              },
            }))
          }
          return true
        }
        const history = [
          ...current.history.slice(0, current.historyIndex + 1),
          path,
        ]
        const next: FinderSession = {
          ...current,
          path,
          history,
          historyIndex: history.length - 1,
          selection: null,
        }
        set((state) => ({
          sessions: { ...state.sessions, [windowId]: next },
        }))
        return true
      },

      back: (windowId) =>
        set(
          (state) =>
            updateSession(state.sessions, windowId, (current) => {
              if (current.historyIndex <= 0) return current
              const historyIndex = current.historyIndex - 1
              return {
                ...current,
                path: current.history[historyIndex],
                historyIndex,
                selection: null,
              }
            }) ?? state
        ),

      forward: (windowId) =>
        set(
          (state) =>
            updateSession(state.sessions, windowId, (current) => {
              if (current.historyIndex >= current.history.length - 1) {
                return current
              }
              const historyIndex = current.historyIndex + 1
              return {
                ...current,
                path: current.history[historyIndex],
                historyIndex,
                selection: null,
              }
            }) ?? state
        ),

      up: (windowId) => {
        const current = get().sessions[windowId]
        if (!current) return
        get().navigate(windowId, dirname(current.path))
      },

      setSelection: (windowId, selection) =>
        set((state) => {
          const current = state.sessions[windowId]
          if (!current) return state
          const next =
            selection !== null &&
            readdir(current.path).some((node) => node.path === selection)
              ? selection
              : null
          if (next === current.selection) return state
          return {
            sessions: {
              ...state.sessions,
              [windowId]: { ...current, selection: next },
            },
          }
        }),

      setViewMode: (windowId, viewMode) =>
        set(
          (state) =>
            updateSession(state.sessions, windowId, (current) =>
              current.viewMode === viewMode ? current : { ...current, viewMode }
            ) ?? state
        ),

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
      name: "finder",
      storage: createPersistStorage<PersistedFinder>(),
      version: 1,
      migrate: (persistedState): PersistedFinder => ({
        sessions: isRecord(persistedState)
          ? normalizeFinderSessions(persistedState.sessions)
          : {},
      }),
      merge: (persistedState, currentState): FinderStore => ({
        ...currentState,
        sessions: isRecord(persistedState)
          ? normalizeFinderSessions(persistedState.sessions)
          : {},
      }),
      partialize: ({ sessions }): PersistedFinder => ({ sessions }),
    }
  )
)
