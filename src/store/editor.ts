import { create } from "zustand"
import { persist } from "zustand/middleware"

import {
  closeEditorFile,
  createInitialEditorSession,
  normalizeEditorSession,
  openEditorFile,
  resizeEditorPanel,
  selectEditorFile,
  setEditorTerminalOpen,
  toggleEditorFolder,
  type EditorPanel,
  type EditorSession,
} from "@/lib/code/session"
import { createPersistStorage } from "@/store/storage"

type EditorStore = {
  sessions: Record<string, EditorSession>
  ensureSession: (windowId: string) => EditorSession
  openFile: (windowId: string, path: string) => void
  closeFile: (windowId: string, path: string) => void
  selectFile: (windowId: string, path: string) => void
  toggleFolder: (windowId: string, folder: string) => void
  setTerminalOpen: (windowId: string, open: boolean) => void
  setPanelSize: (windowId: string, panel: EditorPanel, size: number) => void
  removeSessions: (windowIds: string[]) => void
  reset: () => void
}

type PersistedEditor = Pick<EditorStore, "sessions">

/**
 * Persists open tabs, active file, and expanded folders per Code window.
 * Sessions are removed when their window closes or the desktop resets.
 */
export const useEditorStore = create<EditorStore>()(
  persist(
    (set, get) => ({
      sessions: {},

      ensureSession: (windowId) => {
        const existing = get().sessions[windowId]
        if (existing) {
          const normalized = normalizeEditorSession(existing)
          if (normalized !== existing) {
            set((state) => ({
              sessions: { ...state.sessions, [windowId]: normalized },
            }))
          }
          return normalized
        }
        const session = createInitialEditorSession()
        set((state) => ({
          sessions: { ...state.sessions, [windowId]: session },
        }))
        return session
      },

      openFile: (windowId, path) =>
        set((state) => {
          const current =
            state.sessions[windowId] ?? createInitialEditorSession()
          const next = openEditorFile(current, path)
          if (next === current && state.sessions[windowId]) return state
          return { sessions: { ...state.sessions, [windowId]: next } }
        }),

      closeFile: (windowId, path) =>
        set((state) => {
          const current = state.sessions[windowId]
          if (!current) return state
          const next = closeEditorFile(current, path)
          if (next === current) return state
          return { sessions: { ...state.sessions, [windowId]: next } }
        }),

      selectFile: (windowId, path) =>
        set((state) => {
          const current = state.sessions[windowId]
          if (!current) return state
          const next = selectEditorFile(current, path)
          if (next === current) return state
          return { sessions: { ...state.sessions, [windowId]: next } }
        }),

      toggleFolder: (windowId, folder) =>
        set((state) => {
          const current = state.sessions[windowId]
          if (!current) return state
          const next = toggleEditorFolder(current, folder)
          if (next === current) return state
          return { sessions: { ...state.sessions, [windowId]: next } }
        }),

      setTerminalOpen: (windowId, open) =>
        set((state) => {
          const current = state.sessions[windowId]
          if (!current) return state
          const next = setEditorTerminalOpen(current, open)
          if (next === current) return state
          return { sessions: { ...state.sessions, [windowId]: next } }
        }),

      setPanelSize: (windowId, panel, size) =>
        set((state) => {
          const current = state.sessions[windowId]
          if (!current) return state
          const next = resizeEditorPanel(current, panel, size)
          if (next === current) return state
          return { sessions: { ...state.sessions, [windowId]: next } }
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
      name: "editor",
      storage: createPersistStorage<PersistedEditor>(),
      partialize: ({ sessions }): PersistedEditor => ({ sessions }),
    }
  )
)
