import { create } from "zustand"

import {
  appendTranscript,
  createInitialShellState,
  createInitialTranscript,
  handleTerminalInput,
  type TerminalEffect,
  type TerminalShellState,
} from "@/lib/terminal-shell"

export type TerminalSession = {
  username: string
  transcript: string
  shell: TerminalShellState
}

export type TerminalProcessResult = {
  output: string
  effects: TerminalEffect[]
}

type TerminalStore = {
  sessions: Record<string, TerminalSession>
  ensureSession: (windowId: string, username: string) => TerminalSession
  processInput: (
    windowId: string,
    data: string,
    now?: Date
  ) => TerminalProcessResult | null
  removeSessions: (windowIds: string[]) => void
  reset: () => void
}

export const useTerminalStore = create<TerminalStore>()((set, get) => ({
  sessions: {},

  ensureSession: (windowId, username) => {
    const existing = get().sessions[windowId]
    if (existing?.username === username) {
      return existing
    }
    const session: TerminalSession = {
      username,
      transcript: createInitialTranscript(username),
      shell: createInitialShellState(),
    }
    set((state) => ({
      sessions: { ...state.sessions, [windowId]: session },
    }))
    return session
  },

  processInput: (windowId, data, now) => {
    const session = get().sessions[windowId]
    if (!session) {
      return null
    }
    const result = handleTerminalInput(session.shell, data, {
      now,
      username: session.username,
    })
    set((state) => ({
      sessions: {
        ...state.sessions,
        [windowId]: {
          username: session.username,
          shell: result.state,
          transcript: appendTranscript(session.transcript, result.output),
        },
      },
    }))
    return { output: result.output, effects: result.effects }
  },

  removeSessions: (windowIds) =>
    set((state) => {
      if (windowIds.length === 0) {
        return state
      }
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
}))
