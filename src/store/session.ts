import { create } from "zustand"
import { persist } from "zustand/middleware"

import { USER } from "@/lib/session/profile"
import { writeLastActivity } from "@/lib/session/session"
import { createPersistStorage } from "@/store/storage"
import { useWindowStore } from "@/store/windows"

export type SessionScreen = "desktop" | "lock" | "logout" | "shutdown"

type SessionStore = {
  screen: SessionScreen
  activeUserId: string
  lock: () => void
  logout: () => void
  chooseUser: () => void
  selectUser: (userId: string) => void
  unlock: () => void
  shutdown: () => void
}

type PersistedSession = Pick<SessionStore, "screen" | "activeUserId">

export const useSessionStore = create<SessionStore>()(
  persist(
    (set) => ({
      screen: "lock",
      activeUserId: USER.id,
      lock: () => set({ screen: "lock" }),
      logout: () => {
        useWindowStore.getState().resetWindows()
        set({ screen: "logout" })
      },
      chooseUser: () => set({ screen: "logout" }),
      selectUser: (activeUserId) => set({ screen: "lock", activeUserId }),
      unlock: () => {
        writeLastActivity(Date.now())
        set({ screen: "desktop" })
      },
      shutdown: () => {
        useWindowStore.getState().resetWindows()
        set({ screen: "shutdown" })
      },
    }),
    {
      name: "session",
      storage: createPersistStorage<PersistedSession>(),
      partialize: (state): PersistedSession => ({
        screen: state.screen === "shutdown" ? "lock" : state.screen,
        activeUserId: state.activeUserId,
      }),
    }
  )
)
