import { create } from "zustand"
import { persist } from "zustand/middleware"

import {
  addEditorTerminal,
  closeEditorFile,
  closeEditorTerminal,
  createInitialEditorSession,
  normalizeEditorSession,
  openEditorFile,
  resizeEditorPanel,
  resizeEditorTerminalSplit,
  selectEditorFile,
  selectEditorTerminal,
  setEditorTerminalOpen,
  toggleEditorFolder,
  toggleEditorTerminalSplit,
  type EditorPanel,
  type EditorSession,
  type EditorTerminalSplit,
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
  addTerminal: (windowId: string) => void
  selectTerminal: (windowId: string, terminalId: string) => void
  closeTerminal: (windowId: string, terminalId: string) => void
  toggleTerminalSplit: (
    windowId: string,
    orientation: EditorTerminalSplit
  ) => void
  resizeTerminalSplit: (
    windowId: string,
    orientation: EditorTerminalSplit,
    sizes: Record<string, number>
  ) => void
  setPanelSize: (windowId: string, panel: EditorPanel, size: number) => void
  removeSessions: (windowIds: string[]) => void
  reset: () => void
}

type PersistedEditor = Pick<EditorStore, "sessions">

function updateSession(
  sessions: Record<string, EditorSession>,
  windowId: string,
  update: (current: EditorSession) => EditorSession
) {
  const current = sessions[windowId]
  if (!current) return null
  const next = update(current)
  if (next === current) return null
  return { sessions: { ...sessions, [windowId]: next } }
}

/**
 * Persists open tabs, active file, expanded folders, and terminal layout per
 * Code window. Sessions are removed when their window closes or the desktop resets.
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
          const existing = state.sessions[windowId]
          const current = existing
            ? normalizeEditorSession(existing)
            : createInitialEditorSession()
          const next = openEditorFile(current, path)
          if (next === existing) return state
          return { sessions: { ...state.sessions, [windowId]: next } }
        }),

      closeFile: (windowId, path) =>
        set(
          (state) =>
            updateSession(state.sessions, windowId, (current) =>
              closeEditorFile(current, path)
            ) ?? state
        ),

      selectFile: (windowId, path) =>
        set(
          (state) =>
            updateSession(state.sessions, windowId, (current) =>
              selectEditorFile(current, path)
            ) ?? state
        ),

      toggleFolder: (windowId, folder) =>
        set(
          (state) =>
            updateSession(state.sessions, windowId, (current) =>
              toggleEditorFolder(current, folder)
            ) ?? state
        ),

      setTerminalOpen: (windowId, open) =>
        set(
          (state) =>
            updateSession(state.sessions, windowId, (current) =>
              setEditorTerminalOpen(current, open)
            ) ?? state
        ),

      addTerminal: (windowId) =>
        set(
          (state) =>
            updateSession(state.sessions, windowId, (current) =>
              addEditorTerminal(current)
            ) ?? state
        ),

      selectTerminal: (windowId, terminalId) =>
        set(
          (state) =>
            updateSession(state.sessions, windowId, (current) =>
              selectEditorTerminal(current, terminalId)
            ) ?? state
        ),

      closeTerminal: (windowId, terminalId) =>
        set(
          (state) =>
            updateSession(state.sessions, windowId, (current) =>
              closeEditorTerminal(current, terminalId)
            ) ?? state
        ),

      toggleTerminalSplit: (windowId, orientation) =>
        set(
          (state) =>
            updateSession(state.sessions, windowId, (current) =>
              toggleEditorTerminalSplit(current, orientation)
            ) ?? state
        ),

      resizeTerminalSplit: (windowId, orientation, sizes) =>
        set(
          (state) =>
            updateSession(state.sessions, windowId, (current) =>
              resizeEditorTerminalSplit(current, orientation, sizes)
            ) ?? state
        ),

      setPanelSize: (windowId, panel, size) =>
        set(
          (state) =>
            updateSession(state.sessions, windowId, (current) =>
              resizeEditorPanel(current, panel, size)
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
      name: "editor",
      storage: createPersistStorage<PersistedEditor>(),
      partialize: ({ sessions }): PersistedEditor => ({ sessions }),
    }
  )
)
