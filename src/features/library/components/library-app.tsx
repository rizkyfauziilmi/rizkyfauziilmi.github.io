import * as React from "react"

import { SidebarProvider } from "@/components/ui/sidebar"
import { BookDetail } from "@/features/library/components/book-detail"
import { LibraryCatalog } from "@/features/library/components/library-catalog"
import { LibraryRail } from "@/features/library/components/library-rail"
import { READING_BOOKS } from "@/lib/library/books"
import {
  getLibraryStats,
  getVisibleBooks,
  type LibraryLayout,
  type LibraryShelf,
  type LibrarySort,
} from "@/lib/library/library"
import { cn } from "@/lib/utils"
import { createInitialLibraryState, useLibraryStore } from "@/store/library"

const LIBRARY_STATS = getLibraryStats(READING_BOOKS)

type LibraryAppProps = {
  windowId: string
}

/** Library window with independent persisted shelf, catalog, and detail state. */
export function LibraryApp({ windowId }: LibraryAppProps) {
  const session = useLibraryStore((state) => state.sessions[windowId])
  const selectShelf = useLibraryStore((state) => state.selectShelf)
  const updateQuery = useLibraryStore((state) => state.updateQuery)
  const setSort = useLibraryStore((state) => state.setSort)
  const setLayout = useLibraryStore((state) => state.setLayout)
  const selectBook = useLibraryStore((state) => state.selectBook)
  const setCompactPane = useLibraryStore((state) => state.setCompactPane)

  React.useEffect(() => {
    useLibraryStore.getState().ensureSession(windowId)
  }, [windowId])

  const activeSession = session ?? createInitialLibraryState()
  const { shelf, query, sort, layout, selectedId, compactPane } = activeSession

  const books = React.useMemo(
    () => getVisibleBooks(READING_BOOKS, shelf, query, sort),
    [shelf, query, sort]
  )

  const selectedBook = React.useMemo(
    () => books.find((book) => book.id === selectedId) ?? null,
    [books, selectedId]
  )

  const handleSelectShelf = React.useCallback(
    (shelf: LibraryShelf) => selectShelf(windowId, shelf),
    [selectShelf, windowId]
  )
  const handleQueryChange = React.useCallback(
    (query: string) => updateQuery(windowId, query),
    [updateQuery, windowId]
  )
  const handleSortChange = React.useCallback(
    (sort: LibrarySort) => setSort(windowId, sort),
    [setSort, windowId]
  )
  const handleLayoutChange = React.useCallback(
    (layout: LibraryLayout) => setLayout(windowId, layout),
    [setLayout, windowId]
  )
  const handleSelectBook = React.useCallback(
    (id: string) => selectBook(windowId, id),
    [selectBook, windowId]
  )
  const handleBack = React.useCallback(
    () => setCompactPane(windowId, "catalog"),
    [setCompactPane, windowId]
  )

  return (
    <SidebarProvider
      style={{ "--sidebar-width": "52px" } as React.CSSProperties}
      className="@container/library flex h-full min-h-0 w-full overflow-hidden bg-background text-foreground"
    >
      <LibraryRail
        shelf={shelf}
        stats={LIBRARY_STATS}
        onSelectShelf={handleSelectShelf}
      />

      <div
        className={cn(
          "min-h-0 min-w-0 flex-col @2xl/library:flex @2xl/library:w-72 @2xl/library:flex-none @2xl/library:border-r @2xl/library:border-border",
          compactPane === "catalog" ? "flex flex-1" : "hidden"
        )}
      >
        <LibraryCatalog
          shelf={shelf}
          books={books}
          stats={LIBRARY_STATS}
          query={query}
          sort={sort}
          layout={layout}
          selectedId={selectedBook?.id ?? null}
          onQueryChange={handleQueryChange}
          onSortChange={handleSortChange}
          onLayoutChange={handleLayoutChange}
          onSelect={handleSelectBook}
        />
      </div>

      <div
        className={cn(
          "min-h-0 min-w-0 flex-1 flex-col @2xl/library:flex",
          compactPane === "detail" ? "flex" : "hidden"
        )}
      >
        <BookDetail book={selectedBook} onBack={handleBack} />
      </div>
    </SidebarProvider>
  )
}
