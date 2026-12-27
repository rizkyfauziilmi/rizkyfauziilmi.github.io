import { create } from "zustand"
import { persist } from "zustand/middleware"

import {
  createInitialMailState,
  normalizeMailState,
  type MailState,
} from "@/lib/mail/mail"
import { isWifiConnected } from "@/lib/system/network"
import { useSettingsStore } from "@/store/settings"
import { createPersistStorage } from "@/store/storage"

type MailStore = MailState & {
  markRead: (id: string) => void
  markUnread: (id: string) => void
  toggleRead: (id: string) => void
  toggleStar: (id: string) => void
  trashMessage: (id: string) => void
  restoreMessage: (id: string) => void
  reset: () => void
}

type PersistedMail = MailState

function addId(ids: string[], id: string) {
  return ids.includes(id) ? ids : [...ids, id]
}

function removeId(ids: string[], id: string) {
  return ids.includes(id) ? ids.filter((value) => value !== id) : ids
}

const mailboxOffline = () => !isWifiConnected(useSettingsStore.getState())

/**
 * Persists read, starred, and trashed message ids across windows and sessions.
 * Local mailbox state survives lock/logout/shutdown while seed data stays static.
 * Mutations require Wi-Fi connectivity; offline Mail is cached read-only.
 */
export const useMailStore = create<MailStore>()(
  persist(
    (set) => ({
      ...createInitialMailState(),

      markRead: (id) => {
        if (mailboxOffline()) return
        set((state) => ({
          readIds: addId(state.readIds, id),
        }))
      },

      markUnread: (id) => {
        if (mailboxOffline()) return
        set((state) => ({
          readIds: removeId(state.readIds, id),
        }))
      },

      toggleRead: (id) => {
        if (mailboxOffline()) return
        set((state) => ({
          readIds: state.readIds.includes(id)
            ? state.readIds.filter((value) => value !== id)
            : [...state.readIds, id],
        }))
      },

      toggleStar: (id) => {
        if (mailboxOffline()) return
        set((state) => ({
          starredIds: state.starredIds.includes(id)
            ? state.starredIds.filter((value) => value !== id)
            : [...state.starredIds, id],
        }))
      },

      trashMessage: (id) => {
        if (mailboxOffline()) return
        set((state) => ({
          trashedIds: addId(state.trashedIds, id),
        }))
      },

      restoreMessage: (id) => {
        if (mailboxOffline()) return
        set((state) => ({
          trashedIds: removeId(state.trashedIds, id),
        }))
      },

      reset: () => set(createInitialMailState()),
    }),
    {
      name: "mail",
      storage: createPersistStorage<PersistedMail>(),
      version: 1,
      partialize: ({ readIds, starredIds, trashedIds }): PersistedMail => ({
        readIds,
        starredIds,
        trashedIds,
      }),
      migrate: (persistedState) => normalizeMailState(persistedState),
      merge: (persistedState, currentState): MailStore => ({
        ...currentState,
        ...normalizeMailState(persistedState),
      }),
    }
  )
)
