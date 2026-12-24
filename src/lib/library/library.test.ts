import { READING_BOOKS } from "@/lib/library/books"
import {
  BOOK_STATUS_LABELS,
  describeRating,
  filterBooks,
  formatRating,
  getLibraryStats,
  getLibrarySummary,
  getShelfLabel,
  getSortLabel,
  getVisibleBooks,
  LIBRARY_SHELVES,
  LIBRARY_SORTS,
  sortBooks,
  splitParagraphs,
} from "@/lib/library/library"

describe("reading library data", () => {
  it("keeps the seeded shelf shape and invariants", () => {
    expect(READING_BOOKS).toHaveLength(18)
    expect(new Set(READING_BOOKS.map((book) => book.id)).size).toBe(18)

    const reading = READING_BOOKS.filter((book) => book.status === "reading")
    const finished = READING_BOOKS.filter((book) => book.status === "finished")
    expect(reading).toHaveLength(5)
    expect(finished).toHaveLength(13)

    for (const book of READING_BOOKS) {
      expect(book.href).toMatch(/^https:\/\/www\.goodreads\.com\/book\/show\//)
      expect(book.coverUrl).toMatch(/^https:\/\/m\.media-amazon\.com\//)
      expect(book.synopsis.length).toBeGreaterThan(0)
      expect(book.year).toBeGreaterThan(1900)
    }

    expect(
      READING_BOOKS.find((book) => book.title === "The Kite Runner")
    ).toMatchObject({
      author: "Khaled Hosseini",
      year: 2003,
      status: "reading",
      rating: null,
      review: null,
      href: "https://www.goodreads.com/book/show/77203-the-kite-runner",
    })

    for (const book of reading) {
      expect(book.rating).toBeNull()
      expect(book.review).toBeNull()
    }

    for (const book of finished) {
      expect(book.rating).not.toBeNull()
      expect(book.rating! % 0.5).toBe(0)
      expect(book.rating!).toBeGreaterThanOrEqual(0)
      expect(book.rating!).toBeLessThanOrEqual(5)
      expect(book.review).toEqual(expect.any(String))
      expect(book.review!.length).toBeGreaterThan(0)
    }

    expect(getLibraryStats(READING_BOOKS)).toEqual({
      total: 18,
      reading: 5,
      finished: 13,
      rated: 13,
      averageRating: 3.7,
    })
    expect(BOOK_STATUS_LABELS).toEqual({
      reading: "Reading",
      finished: "Finished",
    })
  })
})

describe("library option metadata", () => {
  it("lists shelves and sorts in display order", () => {
    expect(LIBRARY_SHELVES).toEqual([
      { id: "all", label: "All Books" },
      { id: "reading", label: "Reading" },
      { id: "finished", label: "Finished" },
    ])
    expect(LIBRARY_SORTS).toEqual([
      { id: "added", label: "Added order" },
      { id: "title", label: "Title A–Z" },
      { id: "rating", label: "Highest rated" },
      { id: "year", label: "Newest first" },
    ])
    expect(getShelfLabel("reading")).toBe("Reading")
    expect(getSortLabel("year")).toBe("Newest first")
  })
})

describe("filterBooks", () => {
  it("filters by shelf", () => {
    expect(filterBooks(READING_BOOKS, "all", "")).toHaveLength(18)
    const reading = filterBooks(READING_BOOKS, "reading", "")
    const finished = filterBooks(READING_BOOKS, "finished", "")
    expect(reading).toHaveLength(5)
    expect(finished).toHaveLength(13)
    expect(reading.every((book) => book.status === "reading")).toBe(true)
    expect(finished.every((book) => book.status === "finished")).toBe(true)
  })

  it("searches titles, authors, reviews, and synopses case-insensitively", () => {
    expect(filterBooks(READING_BOOKS, "all", "  HAIL   mary ")).toHaveLength(1)
    expect(filterBooks(READING_BOOKS, "all", "hail mary")[0]?.title).toBe(
      "Project Hail Mary"
    )

    const byAuthor = filterBooks(READING_BOOKS, "all", "tere liye")
    expect(byAuthor.map((book) => book.title)).toEqual(["Hujan"])

    const byReview = filterBooks(READING_BOOKS, "all", "Bennett")
    expect(byReview.map((book) => book.title)).toEqual([
      "Digital Minimalism: Choosing a Focused Life in a Noisy World",
    ])

    const bySynopsis = filterBooks(READING_BOOKS, "all", "Astrophage")
    expect(bySynopsis.map((book) => book.title)).toEqual(["Project Hail Mary"])

    expect(filterBooks(READING_BOOKS, "reading", "Astrophage")).toHaveLength(0)
    expect(filterBooks(READING_BOOKS, "all", "zzzz")).toHaveLength(0)
  })
})

describe("sortBooks", () => {
  it("preserves added order without mutating the input and sorts by all modes", () => {
    const added = sortBooks(READING_BOOKS, "added")
    expect(added).not.toBe(READING_BOOKS)
    expect(added.map((book) => book.id)).toEqual(
      READING_BOOKS.map((book) => book.id)
    )

    const title = sortBooks(READING_BOOKS, "title")
    expect(title[0]?.title).toBe(
      "Approximating The Distance Between Two People"
    )
    expect(title.at(-1)?.title).toBe("The Kudryavka Sequence")
    expect(READING_BOOKS[0]?.title).toBe("Project Hail Mary")

    const rating = sortBooks(READING_BOOKS, "rating")
    expect(rating.slice(0, 2).map((book) => book.title)).toEqual([
      "Digital Minimalism: Choosing a Focused Life in a Noisy World",
      "Project Hail Mary",
    ])
    expect(rating.at(-1)?.title).toBe("The Kite Runner")
    expect(rating.slice(-5).every((book) => book.rating === null)).toBe(true)

    const year = sortBooks(READING_BOOKS, "year")
    expect(year[0]?.title).toBe("Project Hail Mary")
    expect(year.at(-1)?.title).toBe("Tasauf Modern")
  })
})

describe("getVisibleBooks", () => {
  it("combines shelf filtering, search, and sorting", () => {
    expect(
      getVisibleBooks(READING_BOOKS, "reading", "", "added").map(
        (book) => book.title
      )[0]
    ).toBe("Muhammad Al-Fatih 1453")
    expect(
      getVisibleBooks(READING_BOOKS, "all", "hujan", "title").map(
        (book) => book.title
      )
    ).toEqual(["Hujan"])
    expect(getVisibleBooks(READING_BOOKS, "finished", "zzzz", "year")).toEqual(
      []
    )
  })
})

describe("library statistics and formatting", () => {
  it("handles empty and unrated collections", () => {
    expect(getLibraryStats([])).toEqual({
      total: 0,
      reading: 0,
      finished: 0,
      rated: 0,
      averageRating: null,
    })
    const unrated = READING_BOOKS.filter((book) => book.rating === null)
    expect(getLibraryStats(unrated)).toMatchObject({
      total: 5,
      reading: 5,
      finished: 0,
      rated: 0,
      averageRating: null,
    })
  })

  it("formats ratings and summaries", () => {
    expect(formatRating(4.5)).toBe("4.5")
    expect(formatRating(4)).toBe("4.0")
    expect(formatRating(null)).toBe("Unrated")
    expect(describeRating(4.5)).toBe("Rated 4.5 out of 5 stars")
    expect(describeRating(4)).toBe("Rated 4 out of 5 stars")
    expect(describeRating(null)).toBe("Unrated")

    const stats = getLibraryStats(READING_BOOKS)
    expect(getLibrarySummary(stats)).toBe("13 finished · 5 reading · avg 3.7")
    expect(getLibrarySummary(getLibraryStats([]))).toBe("No books yet")
    expect(
      getLibrarySummary({
        total: 2,
        reading: 2,
        finished: 0,
        rated: 0,
        averageRating: null,
      })
    ).toBe("0 finished · 2 reading")
  })

  it("splits prose into paragraphs", () => {
    expect(splitParagraphs("First line.\n\nSecond line.")).toEqual([
      "First line.",
      "Second line.",
    ])
    expect(splitParagraphs("  Only one.  \n\n\n")).toEqual(["Only one."])
  })
})
