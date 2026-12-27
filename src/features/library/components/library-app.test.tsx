// @vitest-environment jsdom
import { fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { SidebarProvider } from "@/components/ui/sidebar"
import { BookCard } from "@/features/library/components/book-card"
import { BookCover } from "@/features/library/components/book-cover"
import { BookDetail } from "@/features/library/components/book-detail"
import { LibraryApp } from "@/features/library/components/library-app"
import { LibraryCatalog } from "@/features/library/components/library-catalog"
import { LibraryRail } from "@/features/library/components/library-rail"
import { RatingStars } from "@/features/library/components/rating-stars"
import { READING_BOOKS } from "@/lib/library/books"
import {
  describeRating,
  formatRating,
  getLibraryStats,
  getLibrarySummary,
  splitParagraphs,
} from "@/lib/library/library"

const noop = () => {}

function emptyOf(text: string) {
  return screen.getByText(text).closest("[data-slot=empty]") as HTMLElement
}

describe("BookCover", () => {
  it("renders a lazy remote cover and falls back to a typographic cover on error", () => {
    const book = READING_BOOKS[0]
    const label = `${book.title} by ${book.author}`

    render(<BookCover book={book} />)
    const image = screen.getByRole("img", { name: label })
    expect(image.tagName).toBe("IMG")
    expect(image).toHaveAttribute("src", book.coverUrl)
    expect(image).toHaveAttribute("loading", "lazy")
    expect(image).toHaveAttribute("decoding", "async")
    expect(image).toHaveAttribute("referrerpolicy", "no-referrer")

    fireEvent.error(image)

    const fallback = screen.getByRole("img", { name: label })
    expect(fallback.tagName).toBe("DIV")
    expect(within(fallback).getByText("Library")).toBeInTheDocument()
    expect(within(fallback).getByText(book.title)).toBeInTheDocument()
    expect(within(fallback).getByText(book.author)).toBeInTheDocument()
  })
})

describe("RatingStars", () => {
  it("renders unrated copy and fractional star fills with clamping", () => {
    const { rerender } = render(<RatingStars rating={null} />)
    expect(screen.getByText("Unrated")).toBeInTheDocument()

    rerender(<RatingStars rating={4.5} />)
    const stars = screen.getByRole("img", {
      name: "Rated 4.5 out of 5 stars",
    })
    expect(stars).toHaveTextContent("4.5")
    expect(stars.querySelector<HTMLElement>("[style]")?.style.width).toBe("90%")

    rerender(<RatingStars rating={0} />)
    const empty = screen.getByRole("img", { name: "Rated 0 out of 5 stars" })
    expect(empty.querySelector<HTMLElement>("[style]")?.style.width).toBe("0%")

    rerender(<RatingStars rating={7} />)
    const full = screen.getByRole("img", { name: "Rated 7 out of 5 stars" })
    expect(full.querySelector<HTMLElement>("[style]")?.style.width).toBe("100%")
  })
})

describe("BookCard", () => {
  it("shows finished ratings and reading states, and reports selection", async () => {
    const user = userEvent.setup()
    const finished = READING_BOOKS[0]
    const ratingLabel = formatRating(finished.rating!)
    const reading = READING_BOOKS.find((book) => book.status === "reading")!
    const onSelect = vi.fn()

    const { rerender } = render(
      <BookCard book={finished} selected onSelect={onSelect} />
    )
    const finishedButton = screen.getByRole("button", {
      name: (name) => name.includes(finished.title),
    })
    expect(finishedButton).toHaveAttribute("aria-current", "true")
    expect(finishedButton.closest('[data-slot="card"]')).not.toBeNull()
    expect(screen.getByText("Finished")).toBeInTheDocument()
    expect(screen.getByText(ratingLabel)).toBeInTheDocument()

    await user.click(finishedButton)
    expect(onSelect).toHaveBeenCalledTimes(1)

    rerender(<BookCard book={reading} selected={false} onSelect={onSelect} />)
    const readingButton = screen.getByRole("button", {
      name: (name) => name.includes(reading.title),
    })
    expect(readingButton).not.toHaveAttribute("aria-current")
    expect(screen.getByText("Reading")).toBeInTheDocument()
    expect(screen.queryByText(ratingLabel)).not.toBeInTheDocument()
  })

  it("renders a compact Item row in list layout while keeping selection behavior", async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    const finished = READING_BOOKS[0]
    const { rerender } = render(
      <BookCard book={finished} selected layout="list" onSelect={onSelect} />
    )

    const button = screen.getByRole("button", {
      name: (name) => name.includes(finished.title),
    })
    expect(button).toHaveAttribute("data-slot", "item")
    expect(button).toHaveAttribute("aria-current", "true")
    expect(screen.getByText("Finished")).toBeInTheDocument()
    expect(screen.getByText(formatRating(finished.rating!))).toBeInTheDocument()

    await user.click(button)
    expect(onSelect).toHaveBeenCalledTimes(1)

    rerender(
      <BookCard
        book={finished}
        selected={false}
        layout="list"
        onSelect={onSelect}
      />
    )
    expect(
      screen.getByRole("button", {
        name: (name) => name.includes(finished.title),
      })
    ).not.toHaveAttribute("aria-current")
  })
})

describe("BookDetail", () => {
  it("renders an empty prompt without a selected book", () => {
    render(<BookDetail book={null} onBack={noop} />)

    expect(screen.getByText("Select a book")).toBeInTheDocument()
    expect(
      screen.getByText(
        "Choose a book from the catalog to read its synopsis and review."
      )
    ).toBeInTheDocument()
  })

  it("renders metadata, synopsis paragraphs, review paragraphs, and navigation", async () => {
    const user = userEvent.setup()
    const onBack = vi.fn()
    const finished = READING_BOOKS[0]
    render(<BookDetail book={finished} onBack={onBack} />)

    await user.click(screen.getByRole("button", { name: "Back to book list" }))
    expect(onBack).toHaveBeenCalledTimes(1)

    expect(screen.getByText("Finished")).toBeInTheDocument()
    expect(
      screen.getByRole("img", { name: describeRating(finished.rating!) })
    ).toBeInTheDocument()

    const goodreads = screen.getByRole("button", {
      name: "View on Goodreads (opens in a new tab)",
    })
    expect(goodreads).toHaveAttribute("href", finished.href)
    expect(goodreads).toHaveAttribute("target", "_blank")
    expect(goodreads).toHaveAttribute("rel", "noreferrer")

    const synopsis = screen.getByRole("region", { name: "Synopsis" })
    const synopsisParagraphs = splitParagraphs(finished.synopsis)
    expect(synopsis.querySelectorAll("p")).toHaveLength(
      synopsisParagraphs.length
    )
    expect(
      within(synopsis).getByText(synopsisParagraphs[0]!)
    ).toBeInTheDocument()

    const review = screen.getByRole("region", { name: "My review" })
    const reviewParagraphs = splitParagraphs(finished.review!)
    expect(review.querySelectorAll("p")).toHaveLength(reviewParagraphs.length)
    expect(within(review).getByText(reviewParagraphs[0]!)).toBeInTheDocument()
  })

  it("handles reading books and finished books without reviews", () => {
    const reading = READING_BOOKS.find((book) => book.status === "reading")!
    const finished = READING_BOOKS[0]
    const { rerender } = render(<BookDetail book={reading} onBack={noop} />)

    expect(screen.getByText("Reading")).toBeInTheDocument()
    expect(screen.getByText("Unrated")).toBeInTheDocument()
    expect(
      screen.getByText(
        "Still reading — a review will appear here once I finish."
      )
    ).toBeInTheDocument()

    rerender(<BookDetail book={{ ...finished, review: null }} onBack={noop} />)
    expect(screen.getByText("No review yet.")).toBeInTheDocument()
  })
})

describe("LibraryRail", () => {
  it("renders shelf counts, active state, and selection callbacks", async () => {
    const user = userEvent.setup()
    const onSelectShelf = vi.fn()
    render(
      <SidebarProvider>
        <LibraryRail
          shelf="reading"
          stats={{
            total: 1,
            reading: 1,
            finished: 0,
            rated: 0,
            averageRating: null,
          }}
          onSelectShelf={onSelectShelf}
        />
      </SidebarProvider>
    )

    expect(screen.getByLabelText("Library shelves")).toBeInTheDocument()
    const all = screen.getByRole("button", { name: "All Books, 1 book" })
    const reading = screen.getByRole("button", { name: "Reading, 1 book" })
    const finished = screen.getByRole("button", {
      name: "Finished, 0 books",
    })
    expect(reading).toHaveAttribute("aria-current", "page")
    expect(all).not.toHaveAttribute("aria-current")

    await user.click(all)
    expect(onSelectShelf).toHaveBeenLastCalledWith("all")
    await user.click(finished)
    expect(onSelectShelf).toHaveBeenLastCalledWith("finished")
    await user.click(reading)
    expect(onSelectShelf).toHaveBeenLastCalledWith("reading")
  })
})

describe("LibraryCatalog", () => {
  const stats = getLibraryStats(READING_BOOKS)
  const firstBook = READING_BOOKS[0]

  it("renders shelf metadata, a single book count, and selects a card", async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(
      <LibraryCatalog
        shelf="reading"
        books={[firstBook]}
        stats={stats}
        query=""
        sort="added"
        layout="grid"
        selectedId={firstBook.id}
        onQueryChange={noop}
        onSortChange={noop}
        onLayoutChange={noop}
        onSelect={onSelect}
      />
    )

    expect(screen.getByRole("heading", { name: "Reading" })).toBeInTheDocument()
    expect(screen.getByText("1 book")).toBeInTheDocument()
    expect(screen.getByText(getLibrarySummary(stats))).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Clear search" })
    ).not.toBeInTheDocument()

    const list = screen.getByRole("list", { name: "Reading book list" })
    expect(within(list).getAllByRole("listitem")).toHaveLength(1)
    await user.click(
      within(list).getByRole("button", {
        name: (name) => name.includes(firstBook.title),
      })
    )
    expect(onSelect).toHaveBeenCalledWith(firstBook.id)
  })

  it("updates and clears the search query and changes sort order", async () => {
    const user = userEvent.setup()
    const onQueryChange = vi.fn()
    const onSortChange = vi.fn()
    render(
      <LibraryCatalog
        shelf="all"
        books={READING_BOOKS}
        stats={stats}
        query="hail"
        sort="added"
        layout="grid"
        selectedId={firstBook.id}
        onQueryChange={onQueryChange}
        onSortChange={onSortChange}
        onLayoutChange={noop}
        onSelect={noop}
      />
    )

    const search = screen.getByRole("searchbox", { name: "Search books" })
    expect(search).toHaveValue("hail")
    fireEvent.change(search, { target: { value: "hail mary" } })
    expect(onQueryChange).toHaveBeenLastCalledWith("hail mary")

    await user.click(screen.getByRole("button", { name: "Clear search" }))
    expect(onQueryChange).toHaveBeenLastCalledWith("")

    await user.click(
      screen.getByRole("button", { name: "Sort books: Added order" })
    )
    const activeSort = await screen.findByRole("menuitem", {
      name: "Added order",
    })
    expect(activeSort.querySelector("svg")).not.toBeNull()
    const newest = screen.getByRole("menuitem", { name: "Newest first" })
    expect(newest.querySelector("svg")).toBeNull()
    await user.click(newest)
    expect(onSortChange).toHaveBeenCalledWith("year")
  })

  it("switches between grid and list catalog layouts", async () => {
    const user = userEvent.setup()
    const onLayoutChange = vi.fn()
    const { rerender } = render(
      <LibraryCatalog
        shelf="all"
        books={READING_BOOKS}
        stats={stats}
        query=""
        sort="added"
        layout="grid"
        selectedId={firstBook.id}
        onQueryChange={noop}
        onSortChange={noop}
        onLayoutChange={onLayoutChange}
        onSelect={noop}
      />
    )

    const grid = screen.getByRole("button", { name: "Grid layout" })
    const list = screen.getByRole("button", { name: "List layout" })
    expect(grid).toHaveAttribute("aria-pressed", "true")
    expect(list).toHaveAttribute("aria-pressed", "false")

    await user.click(list)
    expect(onLayoutChange).toHaveBeenLastCalledWith("list")

    rerender(
      <LibraryCatalog
        shelf="all"
        books={READING_BOOKS}
        stats={stats}
        query=""
        sort="added"
        layout="list"
        selectedId={firstBook.id}
        onQueryChange={noop}
        onSortChange={noop}
        onLayoutChange={onLayoutChange}
        onSelect={noop}
      />
    )
    expect(screen.getByRole("button", { name: "List layout" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )

    await user.click(screen.getByRole("button", { name: "Grid layout" }))
    expect(onLayoutChange).toHaveBeenLastCalledWith("grid")
  })

  it("shows search-aware empty copy and clears the query from the empty state", async () => {
    const user = userEvent.setup()
    const onQueryChange = vi.fn()
    render(
      <LibraryCatalog
        shelf="finished"
        books={[]}
        stats={stats}
        query="zzz"
        sort="added"
        layout="grid"
        selectedId={null}
        onQueryChange={onQueryChange}
        onSortChange={noop}
        onLayoutChange={noop}
        onSelect={noop}
      />
    )

    expect(screen.getByText("No books found")).toBeInTheDocument()
    expect(
      screen.getByText("Try a different search term or clear the search.")
    ).toBeInTheDocument()

    await user.click(
      within(emptyOf("No books found")).getByRole("button", {
        name: "Clear search",
      })
    )
    expect(onQueryChange).toHaveBeenCalledWith("")
  })

  it("shows shelf empty copy without a clear action when there is no query", () => {
    render(
      <LibraryCatalog
        shelf="finished"
        books={[]}
        stats={stats}
        query=""
        sort="added"
        layout="grid"
        selectedId={null}
        onQueryChange={noop}
        onSortChange={noop}
        onLayoutChange={noop}
        onSelect={noop}
      />
    )

    expect(
      screen.getByText("Books added to this shelf will appear here.")
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Clear search" })
    ).not.toBeInTheDocument()
  })
})

describe("LibraryApp", () => {
  it("renders the shelf rail, seeded catalog, and selected book detail", () => {
    render(<LibraryApp windowId="window-1" />)

    expect(screen.getByLabelText("Library shelves")).toBeInTheDocument()
    expect(
      screen.getByRole("navigation", { name: "Shelves" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "All Books, 18 books" })
    ).toHaveAttribute("aria-current", "page")
    expect(
      screen.getByRole("button", { name: "Reading, 5 books" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Finished, 13 books" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "All Books" })
    ).toBeInTheDocument()
    expect(
      screen.getByText(getLibrarySummary(getLibraryStats(READING_BOOKS)))
    ).toBeInTheDocument()
    expect(screen.getByText("18 books")).toBeInTheDocument()
    expect(
      screen.getByRole("searchbox", { name: "Search books" })
    ).toBeInTheDocument()

    const list = screen.getByRole("list", { name: "All Books book list" })
    const items = within(list).getAllByRole("listitem")
    expect(items).toHaveLength(18)
    expect(within(items[0]).getByText("Project Hail Mary")).toBeInTheDocument()
    expect(within(items[0]).getByRole("button")).toHaveAttribute(
      "aria-current",
      "true"
    )
    expect(within(items[1]).getByRole("button")).not.toHaveAttribute(
      "aria-current"
    )

    const detail = screen.getByRole("article")
    expect(
      within(detail).getByRole("heading", { name: "Project Hail Mary" })
    ).toBeInTheDocument()
    expect(within(detail).getByText("Finished")).toBeInTheDocument()
    expect(
      within(detail).getByRole("img", {
        name: describeRating(READING_BOOKS[0].rating!),
      })
    ).toBeInTheDocument()
    const goodreads = within(detail).getByRole("button", {
      name: "View on Goodreads (opens in a new tab)",
    })
    expect(goodreads).toHaveAttribute("href", READING_BOOKS[0].href)
    expect(within(detail).getByText("My review")).toBeInTheDocument()
  })

  it("switches shelves, resets search, and selects the first shelf book", async () => {
    const user = userEvent.setup()
    render(<LibraryApp windowId="window-1" />)

    await user.click(screen.getByRole("button", { name: "Reading, 5 books" }))
    expect(screen.getByRole("heading", { name: "Reading" })).toBeInTheDocument()
    const readingList = screen.getByRole("list", {
      name: "Reading book list",
    })
    expect(within(readingList).getAllByRole("listitem")).toHaveLength(5)
    expect(
      within(readingList).getByText("Muhammad Al-Fatih 1453")
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Muhammad Al-Fatih 1453" })
    ).toBeInTheDocument()
    const readingDetail = screen.getByRole("article")
    expect(within(readingDetail).getByText("Unrated")).toBeInTheDocument()
    expect(
      within(readingDetail).getByText(
        "Still reading — a review will appear here once I finish."
      )
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Finished, 13 books" }))
    expect(
      screen.getByRole("heading", { name: "Finished" })
    ).toBeInTheDocument()
    expect(
      within(
        screen.getByRole("list", { name: "Finished book list" })
      ).getAllByRole("listitem")
    ).toHaveLength(13)
    expect(
      screen.getByRole("heading", { name: "Project Hail Mary" })
    ).toBeInTheDocument()

    await user.click(
      screen.getByRole("button", { name: "All Books, 18 books" })
    )
    expect(
      screen.getByRole("heading", { name: "All Books" })
    ).toBeInTheDocument()
    expect(
      within(
        screen.getByRole("list", { name: "All Books book list" })
      ).getAllByRole("listitem")
    ).toHaveLength(18)
  })

  it("filters with search, updates selection, recovers from empty results, and opens a card", async () => {
    const user = userEvent.setup()
    render(<LibraryApp windowId="window-1" />)

    const search = screen.getByRole("searchbox", { name: "Search books" })
    await user.type(search, "hail")
    expect(screen.getByText("1 book")).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Project Hail Mary" })
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Clear search" }))
    expect(search).toHaveValue("")
    expect(screen.getByText("18 books")).toBeInTheDocument()

    await user.type(search, "tere liye")
    expect(screen.getByText("1 book")).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Hujan" })).toBeInTheDocument()
    expect(
      within(screen.getByRole("article")).getByRole("img", {
        name: "Rated 3.5 out of 5 stars",
      })
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Clear search" }))
    await user.type(search, "zzzz")
    expect(screen.getByText("No books found")).toBeInTheDocument()
    expect(screen.getByText("Select a book")).toBeInTheDocument()

    await user.click(
      within(emptyOf("No books found")).getByRole("button", {
        name: "Clear search",
      })
    )
    expect(search).toHaveValue("")
    expect(
      screen.getByRole("heading", { name: "Project Hail Mary" })
    ).toBeInTheDocument()

    const list = screen.getByRole("list", { name: "All Books book list" })
    await user.click(
      within(list).getByRole("button", {
        name: (name) => name.includes("Atomic Habits"),
      })
    )
    const detail = screen.getByRole("article")
    expect(
      within(detail).getByRole("heading", {
        name: /Atomic Habits/,
      })
    ).toBeInTheDocument()
    expect(
      within(detail).getByRole("img", { name: "Rated 4 out of 5 stars" })
    ).toBeInTheDocument()
    expect(within(detail).getByText("4.0")).toBeInTheDocument()
    expect(screen.getByRole("article").parentElement).not.toHaveClass("hidden")

    await user.click(screen.getByRole("button", { name: "Back to book list" }))
    expect(screen.getByRole("article").parentElement).toHaveClass("hidden")
  })

  it("preserves shelf, search, sort, layout, selection, and compact pane across remounts", async () => {
    const user = userEvent.setup()
    const { unmount } = render(<LibraryApp windowId="window-1" />)

    await user.click(screen.getByRole("button", { name: "Finished, 13 books" }))
    const list = screen.getByRole("list", { name: "Finished book list" })
    await user.click(
      within(list).getByRole("button", {
        name: (name) => name.includes("Atomic Habits"),
      })
    )
    await user.type(
      screen.getByRole("searchbox", { name: "Search books" }),
      "atomic"
    )
    await user.click(
      screen.getByRole("button", { name: "Sort books: Added order" })
    )
    await user.click(await screen.findByRole("menuitem", { name: "Title A–Z" }))
    await user.click(screen.getByRole("button", { name: "List layout" }))
    expect(screen.getByRole("article").parentElement).not.toHaveClass("hidden")
    expect(
      within(
        within(
          screen.getByRole("list", { name: "Finished book list" })
        ).getAllByRole("listitem")[0]
      ).getByRole("button")
    ).toHaveAttribute("data-slot", "item")

    unmount()
    render(<LibraryApp windowId="window-1" />)

    expect(
      screen.getByRole("heading", { name: "Finished" })
    ).toBeInTheDocument()
    expect(screen.getByRole("searchbox", { name: "Search books" })).toHaveValue(
      "atomic"
    )
    expect(
      screen.getByRole("button", { name: "Sort books: Title A–Z" })
    ).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "List layout" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )
    const detail = screen.getByRole("article")
    expect(
      within(detail).getByRole("heading", { name: /Atomic Habits/ })
    ).toBeInTheDocument()
    expect(detail.parentElement).not.toHaveClass("hidden")
  })

  it("keeps Library state independent between windows", async () => {
    const user = userEvent.setup()
    const first = render(<LibraryApp windowId="window-1" />)
    const second = render(<LibraryApp windowId="window-2" />)
    const firstView = within(first.container)
    const secondView = within(second.container)

    await user.click(
      firstView.getByRole("button", { name: "Finished, 13 books" })
    )
    await user.type(
      firstView.getByRole("searchbox", { name: "Search books" }),
      "atomic"
    )
    await user.click(firstView.getByRole("button", { name: "List layout" }))
    await user.click(
      firstView.getByRole("button", { name: "Sort books: Added order" })
    )
    await user.click(await screen.findByRole("menuitem", { name: "Title A–Z" }))
    await user.click(
      firstView.getByRole("button", {
        name: (name) => name.includes("Atomic Habits"),
      })
    )

    expect(
      firstView.getByRole("heading", { name: "Finished" })
    ).toBeInTheDocument()
    expect(
      firstView.getByRole("searchbox", { name: "Search books" })
    ).toHaveValue("atomic")
    expect(
      firstView.getByRole("button", { name: "Sort books: Title A–Z" })
    ).toBeInTheDocument()
    expect(
      firstView.getByRole("button", { name: "List layout" })
    ).toHaveAttribute("aria-pressed", "true")
    expect(
      firstView.getByRole("heading", { name: /Atomic Habits/ })
    ).toBeInTheDocument()
    expect(firstView.getByRole("article").parentElement).not.toHaveClass(
      "hidden"
    )

    expect(
      secondView.getByRole("heading", { name: "All Books" })
    ).toBeInTheDocument()
    expect(
      secondView.getByRole("button", { name: "All Books, 18 books" })
    ).toHaveAttribute("aria-current", "page")
    expect(
      secondView.getByRole("searchbox", { name: "Search books" })
    ).toHaveValue("")
    expect(
      secondView.getByRole("button", { name: "Sort books: Added order" })
    ).toBeInTheDocument()
    expect(
      secondView.getByRole("button", { name: "Grid layout" })
    ).toHaveAttribute("aria-pressed", "true")
    const secondList = secondView.getByRole("list", {
      name: "All Books book list",
    })
    expect(within(secondList).getAllByRole("listitem")).toHaveLength(18)
    expect(
      within(secondView.getByRole("article")).getByRole("heading", {
        name: "Project Hail Mary",
      })
    ).toBeInTheDocument()
    expect(secondView.getByRole("article").parentElement).toHaveClass("hidden")
  })

  it("sorts the catalog from the sort menu", async () => {
    const user = userEvent.setup()
    render(<LibraryApp windowId="window-1" />)

    await user.click(
      screen.getByRole("button", { name: "Sort books: Added order" })
    )
    await user.click(await screen.findByRole("menuitem", { name: "Title A–Z" }))

    expect(
      screen.getByRole("button", { name: "Sort books: Title A–Z" })
    ).toBeInTheDocument()
    const items = within(
      screen.getByRole("list", { name: "All Books book list" })
    ).getAllByRole("listitem")
    expect(
      within(items[0]).getByText(
        "Approximating The Distance Between Two People"
      )
    ).toBeInTheDocument()
  })
})
