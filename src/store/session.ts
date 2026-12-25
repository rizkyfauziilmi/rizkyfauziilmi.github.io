import { create } from "zustand"
import { persist } from "zustand/middleware"

import { USER } from "@/lib/session/profile"
import { writeLastActivity } from "@/lib/session/session"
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
  unlock: () => void
  shutdown: () => void
  openSessionActions: () => void
  closeSessionActions: () => void
}

type PersistedSession = Pick<SessionStore, "screen" | "activeUserId">

/**
 * Tracks the active screen and user. Logout and shutdown reset all desktop
 * windows; persisted `shutdown` is restored as `lock` so a reload starts locked.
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
      unlock: () => {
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
