import { create } from "zustand"
import { persist } from "zustand/middleware"

import { findFile } from "@/lib/filesystem/filesystem"
import { createPersistStorage } from "@/store/storage"

/** File open in one Viewer window; null means unavailable or invalid. */
export type ViewerSession = {
  path: string | null
}

type ViewerStore = {
  sessions: Record<string, ViewerSession>
  ensureSession: (windowId: string, path?: string) => ViewerSession
  setFile: (windowId: string, path: string) => void
  removeSessions: (windowIds: string[]) => void
  reset: () => void
}

type PersistedViewer = Pick<ViewerStore, "sessions">

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function resolveSessionPath(path: unknown): string | null | undefined {
  if (path === null) return null
  if (typeof path !== "string") return undefined
  return findFile(path)?.path ?? null
}

function normalizeViewerSession(value: unknown): ViewerSession | null {
  if (!isRecord(value)) return null
  const path = resolveSessionPath(value.path)
  return path === undefined ? null : { path }
}

function normalizeViewerSessions(
  value: unknown
): Record<string, ViewerSession> {
  if (!isRecord(value)) return {}
  const sessions: Record<string, ViewerSession> = {}
  for (const [windowId, rawSession] of Object.entries(value)) {
    const normalized = normalizeViewerSession(rawSession)
    if (normalized) sessions[windowId] = normalized
  }
  return sessions
}

/**
 * Persists the file path per Viewer window and resolves it against the
 * read-only filesystem on create and rehydration, falling back to a clean
 * unavailable state for missing or invalid paths.
 */
export const useViewerStore = create<ViewerStore>()(
  persist(
    (set, get) => ({
      sessions: {},

      ensureSession: (windowId, path) => {
        const existing = get().sessions[windowId]
        if (existing) {
          const normalized = normalizeViewerSession(existing) ?? { path: null }
          if (normalized.path !== existing.path) {
            set((state) => ({
              sessions: { ...state.sessions, [windowId]: normalized },
            }))
            return normalized
          }
          return existing
        }
        const session: ViewerSession = {
          path: resolveSessionPath(path) ?? null,
        }
        set((state) => ({
          sessions: { ...state.sessions, [windowId]: session },
        }))
        return session
      },

      setFile: (windowId, path) =>
        set((state) => {
          const next: ViewerSession = {
            path: resolveSessionPath(path) ?? null,
          }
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
      name: "viewer",
      storage: createPersistStorage<PersistedViewer>(),
      version: 1,
      migrate: (persistedState): PersistedViewer => ({
        sessions: isRecord(persistedState)
          ? normalizeViewerSessions(persistedState.sessions)
          : {},
      }),
      merge: (persistedState, currentState): ViewerStore => ({
        ...currentState,
        sessions: isRecord(persistedState)
          ? normalizeViewerSessions(persistedState.sessions)
          : {},
      }),
      partialize: ({ sessions }): PersistedViewer => ({ sessions }),
    }
  )
)
