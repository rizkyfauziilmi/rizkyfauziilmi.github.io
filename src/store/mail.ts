import { create } from "zustand"
import { persist } from "zustand/middleware"

import { createInitialMailState, type MailState } from "@/lib/mail/mail"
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

/**
 * Persists read, starred, and trashed message ids across windows and sessions.
 * Local mailbox state survives lock/logout/shutdown while seed data stays static.
 */
export const useMailStore = create<MailStore>()(
  persist(
    (set) => ({
      ...createInitialMailState(),

      markRead: (id) =>
        set((state) => ({
          readIds: addId(state.readIds, id),
        })),

      markUnread: (id) =>
        set((state) => ({
          readIds: removeId(state.readIds, id),
        })),

      toggleRead: (id) =>
        set((state) => ({
          readIds: state.readIds.includes(id)
            ? state.readIds.filter((value) => value !== id)
            : [...state.readIds, id],
        })),

      toggleStar: (id) =>
        set((state) => ({
          starredIds: state.starredIds.includes(id)
            ? state.starredIds.filter((value) => value !== id)
            : [...state.starredIds, id],
        })),

      trashMessage: (id) =>
        set((state) => ({
          trashedIds: addId(state.trashedIds, id),
        })),

      restoreMessage: (id) =>
        set((state) => ({
          trashedIds: removeId(state.trashedIds, id),
        })),

      reset: () => set(createInitialMailState()),
    }),
    {
      name: "mail",
      storage: createPersistStorage<PersistedMail>(),
      partialize: ({ readIds, starredIds, trashedIds }): PersistedMail => ({
        readIds,
        starredIds,
        trashedIds,
      }),
    }
  )
)
