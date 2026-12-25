import { create } from "zustand"
import { persist } from "zustand/middleware"

import type { ResolvedTheme } from "@/lib/system/theme"
import {
  appendTranscript,
  createInitialShellState,
  createInitialTranscript,
  handleTerminalInput,
  type TerminalEffect,
  type TerminalShellState,
  type TerminalTuiId,
} from "@/lib/terminal/terminal-shell"
import { createPersistStorage } from "@/store/storage"

/** Persisted shell session for one terminal window. */
export type TerminalSession = {
  username: string
  startedAt: number
  transcript: string
  shell: TerminalShellState
  /** Full-screen TUI currently owning the terminal, restored on remount. */
  activeTui: TerminalTuiId | null
}

/** Runtime values that are not persisted with the terminal session. */
export type TerminalProcessContext = {
  now?: Date
  theme: ResolvedTheme
}

export type TerminalProcessResult = {
  output: string
  effects: TerminalEffect[]
}

type TerminalStore = {
  sessions: Record<string, TerminalSession>
  ensureSession: (
    windowId: string,
    username: string,
    now?: Date
  ) => TerminalSession
  processInput: (
    windowId: string,
    data: string,
    context: TerminalProcessContext
  ) => TerminalProcessResult | null
  setActiveTui: (windowId: string, activeTui: TerminalTuiId | null) => void
  removeSessions: (windowIds: string[]) => void
  reset: () => void
}

type PersistedTerminal = Pick<TerminalStore, "sessions">

/**
 * Persists transcripts and shell state per window; sessions are removed when
 * their window closes or the desktop resets.
 */
export const useTerminalStore = create<TerminalStore>()(
  persist(
    (set, get) => ({
      sessions: {},

      ensureSession: (windowId, username, now = new Date()) => {
        const existing = get().sessions[windowId]
        // A different active user gets a fresh shell and transcript.
        if (existing?.username === username) {
          if (existing.activeTui !== undefined) return existing
          const normalized: TerminalSession = { ...existing, activeTui: null }
          set((state) => ({
            sessions: { ...state.sessions, [windowId]: normalized },
          }))
          return normalized
        }
        const session: TerminalSession = {
          username,
          startedAt: now.getTime(),
          transcript: createInitialTranscript(username),
          shell: createInitialShellState(),
          activeTui: null,
        }
        set((state) => ({
          sessions: { ...state.sessions, [windowId]: session },
        }))
        return session
      },

      processInput: (windowId, data, context) => {
        const session = get().sessions[windowId]
        if (!session) {
          return null
        }
        const result = handleTerminalInput(session.shell, data, {
          now: context.now,
          username: session.username,
          theme: context.theme,
          startedAt: new Date(session.startedAt),
        })
        set((state) => ({
          sessions: {
            ...state.sessions,
            [windowId]: {
              username: session.username,
              startedAt: session.startedAt,
              shell: result.state,
              transcript: appendTranscript(session.transcript, result.output),
              activeTui: session.activeTui ?? null,
            },
          },
        }))
        return { output: result.output, effects: result.effects }
      },

      setActiveTui: (windowId, activeTui) =>
        set((state) => {
          const session = state.sessions[windowId]
          if (!session || (session.activeTui ?? null) === activeTui) {
            return state
          }
          return {
            sessions: {
              ...state.sessions,
              [windowId]: { ...session, activeTui },
            },
          }
        }),

      removeSessions: (windowIds) =>
        set((state) => {
          if (windowIds.length === 0) {
            return state
          }
          const sessions = { ...state.sessions }
          let changed = false
          for (const sessionId of Object.keys(sessions)) {
            const owned = windowIds.some(
              (windowId) =>
                sessionId === windowId || sessionId.startsWith(`${windowId}:`)
            )
            if (owned) {
              delete sessions[sessionId]
              changed = true
            }
          }
          return changed ? { sessions } : state
        }),

      reset: () => set({ sessions: {} }),
    }),
    {
      name: "terminal",
      storage: createPersistStorage<PersistedTerminal>(),
      partialize: ({ sessions }): PersistedTerminal => ({ sessions }),
    }
  )
)
