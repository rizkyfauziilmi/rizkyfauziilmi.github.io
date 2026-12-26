import { create } from "zustand"
import { persist } from "zustand/middleware"

import type { AuthProof } from "@/lib/session/auth"
import { USER } from "@/lib/session/profile"
import { writeLastActivity } from "@/lib/session/session"
import { useAuthStore } from "@/store/auth"
import { createPersistStorage } from "@/store/storage"
import { useMusicPlaybackStore } from "@/store/music-playback"
import { useWindowStore } from "@/store/windows"

/** Active full-screen session state; fresh sessions start on `lock`. */
export type SessionScreen = "desktop" | "lock" | "logout" | "shutdown"

type SessionStore = {
  screen: SessionScreen
  activeUserId: string
  sessionActionsOpen: boolean
  lock: () => void
  logout: () => void
  chooseUser: () => void
  selectUser: (userId: string) => void
  unlock: (proof: AuthProof, signal?: AbortSignal) => Promise<void>
  shutdown: () => void
  openSessionActions: () => void
  closeSessionActions: () => void
}

type PersistedSession = Pick<SessionStore, "screen" | "activeUserId">

/**
 * Tracks the active screen and user. Unlocking always verifies the supplied
 * password or fingerprint proof before entering the desktop. Logout and
 * shutdown reset all desktop windows; persisted `shutdown` is restored as
 * `lock` so a reload starts locked.
 */
export const useSessionStore = create<SessionStore>()(
  persist(
    (set) => ({
      screen: "lock",
      activeUserId: USER.id,
      sessionActionsOpen: false,
      lock: () => {
        useMusicPlaybackStore.getState().pause()
        set({ screen: "lock", sessionActionsOpen: false })
      },
      logout: () => {
        useWindowStore.getState().resetWindows()
        set({ screen: "logout", sessionActionsOpen: false })
      },
      chooseUser: () => set({ screen: "logout", sessionActionsOpen: false }),
      selectUser: (activeUserId) =>
        set({ screen: "lock", activeUserId, sessionActionsOpen: false }),
      unlock: async (proof, signal) => {
        await useAuthStore.getState().verifyProof(proof)
        if (signal?.aborted) return
        writeLastActivity(Date.now())
        set({ screen: "desktop", sessionActionsOpen: false })
      },
      shutdown: () => {
        useWindowStore.getState().resetWindows()
        set({ screen: "shutdown", sessionActionsOpen: false })
      },
      openSessionActions: () => set({ sessionActionsOpen: true }),
      closeSessionActions: () => set({ sessionActionsOpen: false }),
    }),
    {
      name: "session",
      storage: createPersistStorage<PersistedSession>(),
      partialize: (state): PersistedSession => ({
        // Transient shutdown screen must not survive a page reload.
        screen: state.screen === "shutdown" ? "lock" : state.screen,
        activeUserId: state.activeUserId,
      }),
    }
  )
)
