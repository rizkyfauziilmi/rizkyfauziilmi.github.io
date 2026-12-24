import { create } from "zustand"
import { persist } from "zustand/middleware"

import { READING_BOOKS } from "@/lib/library/books"
import {
  getVisibleBooks,
  type LibraryLayout,
  type LibraryShelf,
  type LibrarySort,
} from "@/lib/library/library"
import { createPersistStorage } from "@/store/storage"

/** Pane shown when the Library window uses its compact single-pane layout. */
export type LibraryPane = "catalog" | "detail"

/** UI state remembered by one Library window across minimize/restore and reloads. */
export type LibraryState = {
  shelf: LibraryShelf
  query: string
  sort: LibrarySort
  layout: LibraryLayout
  selectedId: string | null
  compactPane: LibraryPane
}

type LibraryStore = {
  sessions: Record<string, LibraryState>
  ensureSession: (windowId: string) => LibraryState
  selectShelf: (windowId: string, shelf: LibraryShelf) => void
  updateQuery: (windowId: string, query: string) => void
  setSort: (windowId: string, sort: LibrarySort) => void
  setLayout: (windowId: string, layout: LibraryLayout) => void
  selectBook: (windowId: string, id: string) => void
  setCompactPane: (windowId: string, pane: LibraryPane) => void
  removeSessions: (windowIds: string[]) => void
  reset: () => void
}

type PersistedLibrary = Pick<LibraryStore, "sessions">

/** Fresh shelf, search, sort, layout, selection, and pane state for a Library window. */
export function createInitialLibraryState(): LibraryState {
  return {
    shelf: "all",
    query: "",
    sort: "added",
    layout: "grid",
    selectedId: READING_BOOKS[0].id,
    compactPane: "catalog",
  }
}

function updateSession(
  state: LibraryStore,
  windowId: string,
  update: (current: LibraryState) => LibraryState
): LibraryStore | Pick<LibraryStore, "sessions"> {
  const current = state.sessions[windowId]
  if (!current) return state
  return {
    sessions: { ...state.sessions, [windowId]: update(current) },
  }
}

/**
 * Persists shelf, search, sort order, layout, selected book, and compact pane
 * per Library window so each window stays independent across minimize and
 * reload. Sessions are removed when their window closes or the desktop resets.
 */
export const useLibraryStore = create<LibraryStore>()(
  persist(
    (set, get) => ({
      sessions: {},

      ensureSession: (windowId) => {
        const existing = get().sessions[windowId]
        if (existing) return existing
        const session = createInitialLibraryState()
        set((state) => ({
          sessions: { ...state.sessions, [windowId]: session },
        }))
        return session
      },

      selectShelf: (windowId, shelf) =>
        set((state) =>
          updateSession(state, windowId, (current) => ({
            ...current,
            shelf,
            query: "",
            compactPane: "catalog",
            selectedId:
              getVisibleBooks(READING_BOOKS, shelf, "", current.sort)[0]?.id ??
              null,
          }))
        ),

      updateQuery: (windowId, query) =>
        set((state) =>
          updateSession(state, windowId, (current) => {
            const books = getVisibleBooks(
              READING_BOOKS,
              current.shelf,
              query,
              current.sort
            )
            const stillVisible =
              current.selectedId !== null &&
              books.some((book) => book.id === current.selectedId)
            return {
              ...current,
              query,
              selectedId: stillVisible
                ? current.selectedId
                : (books[0]?.id ?? null),
            }
          })
        ),

      setSort: (windowId, sort) =>
        set((state) =>
          updateSession(state, windowId, (current) => ({
            ...current,
            sort,
          }))
        ),

      setLayout: (windowId, layout) =>
        set((state) =>
          updateSession(state, windowId, (current) => ({
            ...current,
            layout,
          }))
        ),

      selectBook: (windowId, id) =>
        set((state) =>
          updateSession(state, windowId, (current) => ({
            ...current,
            selectedId: id,
            compactPane: "detail",
          }))
        ),

      setCompactPane: (windowId, compactPane) =>
        set((state) =>
          updateSession(state, windowId, (current) => ({
            ...current,
            compactPane,
          }))
        ),

      removeSessions: (windowIds) =>
        set((state) => {
          if (windowIds.length === 0) return state
          let changed = false
          const sessions = { ...state.sessions }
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
      name: "library",
      storage: createPersistStorage<PersistedLibrary>(),
      partialize: ({ sessions }): PersistedLibrary => ({ sessions }),
    }
  )
)
