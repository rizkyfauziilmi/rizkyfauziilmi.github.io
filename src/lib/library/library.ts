import type { Book, BookStatus } from "@/lib/library/books"

/** Shelf filter in the library rail. */
export type LibraryShelf = "all" | "reading" | "finished"

/** Sort order for the library catalog. */
export type LibrarySort = "added" | "title" | "rating" | "year"

/** Catalog layout selected in the library toolbar. */
export type LibraryLayout = "grid" | "list"

/** Shelf metadata rendered by the library rail. */
export type LibraryShelfOption = {
  id: LibraryShelf
  label: string
}

/** Sort metadata rendered by the catalog sort menu. */
export type LibrarySortOption = {
  id: LibrarySort
  label: string
}

/** Aggregate counts and average rating for a set of books. */
export type LibraryStats = {
  total: number
  reading: number
  finished: number
  rated: number
  averageRating: number | null
}

const SHELF_LABELS: Record<LibraryShelf, string> = {
  all: "All Books",
  reading: "Reading",
  finished: "Finished",
}

const SORT_LABELS: Record<LibrarySort, string> = {
  added: "Added order",
  title: "Title A–Z",
  rating: "Highest rated",
  year: "Newest first",
}

const SHELF_IDS = Object.keys(SHELF_LABELS) as LibraryShelf[]
const SORT_IDS = Object.keys(SORT_LABELS) as LibrarySort[]

/** Display labels for each reading status. */
export const BOOK_STATUS_LABELS: Record<BookStatus, string> = {
  reading: "Reading",
  finished: "Finished",
}

/** Shelves shown in the library rail, in display order. */
export const LIBRARY_SHELVES: LibraryShelfOption[] = SHELF_IDS.map((id) => ({
  id,
  label: SHELF_LABELS[id],
}))

/** Sort options shown in the catalog menu, in display order. */
export const LIBRARY_SORTS: LibrarySortOption[] = SORT_IDS.map((id) => ({
  id,
  label: SORT_LABELS[id],
}))

/** Returns the display label for a shelf id. */
export function getShelfLabel(shelf: LibraryShelf) {
  return SHELF_LABELS[shelf]
}

/** Returns the display label for a sort id. */
export function getSortLabel(sort: LibrarySort) {
  return SORT_LABELS[sort]
}

/** Filters books by shelf status and case-insensitive search terms across metadata and prose. */
export function filterBooks(
  books: Book[],
  shelf: LibraryShelf,
  query: string
): Book[] {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)

  return books.filter((book) => {
    if (shelf !== "all" && book.status !== shelf) return false
    if (terms.length === 0) return true
    const haystack = [book.title, book.author, book.review ?? "", book.synopsis]
      .join("\n")
      .toLowerCase()
    return terms.every((term) => haystack.includes(term))
  })
}

/** Returns a sorted copy of the books; ties keep their existing order. */
export function sortBooks(books: Book[], sort: LibrarySort): Book[] {
  const sorted = [...books]
  switch (sort) {
    case "added":
      return sorted
    case "title":
      return sorted.sort((a, b) =>
        a.title.localeCompare(b.title, "en", { sensitivity: "base" })
      )
    case "rating":
      return sorted.sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1))
    case "year":
      return sorted.sort((a, b) => b.year - a.year)
  }
}

/** Filters books by shelf and search, then returns them in the requested sort order. */
export function getVisibleBooks(
  books: Book[],
  shelf: LibraryShelf,
  query: string,
  sort: LibrarySort
): Book[] {
  return sortBooks(filterBooks(books, shelf, query), sort)
}

/** Computes shelf counts and the average of rated books, rounded to one decimal. */
export function getLibraryStats(books: Book[]): LibraryStats {
  let reading = 0
  let finished = 0
  let rated = 0
  let ratingTotal = 0

  for (const book of books) {
    if (book.status === "reading") {
      reading += 1
    } else {
      finished += 1
    }
    if (book.rating !== null) {
      rated += 1
      ratingTotal += book.rating
    }
  }

  return {
    total: books.length,
    reading,
    finished,
    rated,
    averageRating:
      rated === 0 ? null : Math.round((ratingTotal / rated) * 10) / 10,
  }
}

/** Formats a numeric rating with one decimal, or "Unrated" when missing. */
export function formatRating(rating: number | null) {
  return rating === null ? "Unrated" : rating.toFixed(1)
}

/** Builds an accessible label describing a numeric rating out of five stars. */
export function describeRating(rating: number | null) {
  return rating === null ? "Unrated" : `Rated ${rating} out of 5 stars`
}

/** Summarizes library counts and average rating for the catalog header. */
export function getLibrarySummary(stats: LibraryStats) {
  if (stats.total === 0) return "No books yet"
  const parts = [`${stats.finished} finished`, `${stats.reading} reading`]
  if (stats.averageRating !== null) {
    parts.push(`avg ${stats.averageRating.toFixed(1)}`)
  }
  return parts.join(" · ")
}

/** Splits prose on blank lines into trimmed, non-empty paragraphs. */
export function splitParagraphs(text: string) {
  return text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
}
