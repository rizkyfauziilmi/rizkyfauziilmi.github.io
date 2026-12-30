import { create } from "zustand"
import { persist, type PersistStorage } from "zustand/middleware"

import type { TimeFormat } from "@/lib/system/os-clock"
import type { ResolvedTheme } from "@/lib/system/theme"
import {
  appendTranscript,
  createInitialShellState,
  createInitialTranscript,
  handleTerminalInput,
  normalizeShellCwd,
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
  realNow?: Date
  timeFormat?: TimeFormat
  showSeconds?: boolean
  dateFormat?: string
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

const TERMINAL_PERSIST_THROTTLE_MS = 250

type ThrottledTerminalStorage = PersistStorage<PersistedTerminal> & {
  flush: () => void
}

function createThrottledTerminalStorage(): ThrottledTerminalStorage {
  const base = createPersistStorage<PersistedTerminal>()!
  let pending: {
    name: string
    value: Parameters<typeof base.setItem>[1]
  } | null = null
  let timer: ReturnType<typeof setTimeout> | null = null

  const flush = () => {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
    if (!pending) return
    const { name, value } = pending
    pending = null
    void base.setItem(name, value)
  }

  const storage: PersistStorage<PersistedTerminal> = {
    getItem: (name) => base.getItem(name),
    setItem: (name, value) => {
      pending = { name, value }
      if (timer === null) {
        timer = setTimeout(flush, TERMINAL_PERSIST_THROTTLE_MS)
      }
    },
    removeItem: (name) => {
      pending = null
      if (timer !== null) {
        clearTimeout(timer)
        timer = null
      }
      void base.removeItem(name)
    },
  }

  if (
    typeof window !== "undefined" &&
    typeof window.addEventListener === "function"
  ) {
    window.addEventListener("pagehide", flush)
    window.addEventListener("beforeunload", flush)
  }

  return Object.assign(storage, { flush })
}

const terminalStorage = createThrottledTerminalStorage()

function normalizeTerminalSession(session: TerminalSession): TerminalSession {
  const cwd = normalizeShellCwd(session.shell?.cwd)
  const activeTui = session.activeTui ?? null
  if (session.activeTui !== undefined && session.shell?.cwd === cwd) {
    return session
  }
  return { ...session, shell: { ...session.shell, cwd }, activeTui }
}

/**
 * Persists transcripts and shell state per window; sessions are removed when
 * their window closes or the desktop resets. Keystroke updates are coalesced
 * while command submits and lifecycle changes flush synchronously.
 */
export const useTerminalStore = create<TerminalStore>()(
  persist(
    (set, get) => ({
      sessions: {},

      ensureSession: (windowId, username, now = new Date()) => {
        const existing = get().sessions[windowId]
        // A different active user gets a fresh shell and transcript.
        if (existing?.username === username) {
          const normalized = normalizeTerminalSession(existing)
          if (normalized === existing) return existing
          set((state) => ({
            sessions: { ...state.sessions, [windowId]: normalized },
          }))
          terminalStorage.flush()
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
        terminalStorage.flush()
        return session
      },

      processInput: (windowId, data, context) => {
        const session = get().sessions[windowId]
        if (!session) {
          return null
        }
        const result = handleTerminalInput(session.shell, data, {
          now: context.now,
          realNow: context.realNow,
          timeFormat: context.timeFormat,
          showSeconds: context.showSeconds,
          dateFormat: context.dateFormat,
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
        if (/[\r\n]/.test(data)) terminalStorage.flush()
        return { output: result.output, effects: result.effects }
      },

      setActiveTui: (windowId, activeTui) => {
        let changed = false
        set((state) => {
          const session = state.sessions[windowId]
          if (!session || (session.activeTui ?? null) === activeTui) {
            return state
          }
          changed = true
          return {
            sessions: {
              ...state.sessions,
              [windowId]: { ...session, activeTui },
            },
          }
        })
        if (changed) terminalStorage.flush()
      },

      removeSessions: (windowIds) => {
        let changed = false
        set((state) => {
          if (windowIds.length === 0) {
            return state
          }
          const sessions = { ...state.sessions }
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
        })
        if (changed) terminalStorage.flush()
      },

      reset: () => {
        set({ sessions: {} })
        terminalStorage.flush()
      },
    }),
    {
      name: "terminal",
      storage: terminalStorage,
      partialize: ({ sessions }): PersistedTerminal => ({ sessions }),
      merge: (persistedState, currentState): TerminalStore => {
        const sessions =
          typeof persistedState === "object" &&
          persistedState !== null &&
          "sessions" in persistedState
            ? (persistedState as PersistedTerminal).sessions
            : undefined
        if (!sessions) return currentState
        return {
          ...currentState,
          sessions: Object.fromEntries(
            Object.entries(sessions).map(([windowId, session]) => [
              windowId,
              normalizeTerminalSession(session),
            ])
          ),
        }
      },
    }
  )
)
