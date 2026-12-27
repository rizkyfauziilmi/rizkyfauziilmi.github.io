import {
  ArrowUpDown,
  Check,
  LayoutGrid,
  List,
  Search,
  SearchX,
  X,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { BookCard } from "@/features/library/components/book-card"
import type { Book } from "@/lib/library/books"
import {
  getLibrarySummary,
  getShelfLabel,
  getSortLabel,
  LIBRARY_SORTS,
  type LibraryLayout,
  type LibraryShelf,
  type LibrarySort,
  type LibraryStats,
} from "@/lib/library/library"
import { cn } from "@/lib/utils"

type LibraryCatalogProps = {
  shelf: LibraryShelf
  books: Book[]
  stats: LibraryStats
  query: string
  sort: LibrarySort
  layout: LibraryLayout
  selectedId: string | null
  onQueryChange: (query: string) => void
  onSortChange: (sort: LibrarySort) => void
  onLayoutChange: (layout: LibraryLayout) => void
  onSelect: (id: string) => void
}

/** Searchable, sortable book catalog with grid and list layouts. */
export function LibraryCatalog({
  shelf,
  books,
  stats,
  query,
  sort,
  layout,
  selectedId,
  onQueryChange,
  onSortChange,
  onLayoutChange,
  onSelect,
}: LibraryCatalogProps) {
  const label = getShelfLabel(shelf)
  const sortLabel = getSortLabel(sort)
  const trimmedQuery = query.trim()

  return (
    <section
      aria-label={`${label} catalog`}
      className="flex h-full min-h-0 flex-col bg-background"
    >
      <div className="flex shrink-0 flex-col gap-2 border-b border-border/70 p-2.5">
        <div className="flex items-center justify-between gap-2 px-1">
          <h2 className="truncate text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            {label}
          </h2>
          <Badge
            variant="secondary"
            className="h-5 min-w-5 justify-center px-1.5 text-[10px] font-normal tabular-nums"
          >
            {books.length}
          </Badge>
        </div>
        <p className="px-1 text-[11px] text-muted-foreground">
          {getLibrarySummary(stats)}
        </p>
        <InputGroup className="h-8">
          <InputGroupAddon align="inline-start">
            <Search aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Search books"
            aria-label="Search books"
            autoComplete="off"
            className="[&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                variant="ghost"
                size="icon-xs"
                aria-label="Clear search"
                onClick={() => onQueryChange("")}
              >
                <X aria-hidden="true" />
              </InputGroupButton>
            </InputGroupAddon>
          )}
        </InputGroup>
        <div className="flex items-center justify-between gap-2 px-1">
          <span className="text-[11px] text-muted-foreground">
            {books.length === 1 ? "1 book" : `${books.length} books`}
          </span>
          <div className="flex items-center gap-1">
            <ToggleGroup
              aria-label="Catalog layout"
              value={[layout]}
              onValueChange={(values) => {
                const next = values[0] as LibraryLayout | undefined
                if (next && next !== layout) onLayoutChange(next)
              }}
              spacing={0}
              className="flex items-center gap-0.5"
            >
              <ToggleGroupItem
                value="grid"
                size="sm"
                aria-label="Grid layout"
                title="Grid layout"
                className="size-7 min-w-7 rounded-md px-0 text-muted-foreground aria-pressed:text-foreground"
              >
                <LayoutGrid aria-hidden="true" />
              </ToggleGroupItem>
              <ToggleGroupItem
                value="list"
                size="sm"
                aria-label="List layout"
                title="List layout"
                className="size-7 min-w-7 rounded-md px-0 text-muted-foreground aria-pressed:text-foreground"
              >
                <List aria-hidden="true" />
              </ToggleGroupItem>
            </ToggleGroup>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    aria-label={`Sort books: ${sortLabel}`}
                    className="text-muted-foreground"
                  />
                }
              >
                <ArrowUpDown aria-hidden="true" />
                {sortLabel}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                {LIBRARY_SORTS.map((option) => (
                  <DropdownMenuItem
                    key={option.id}
                    onClick={() => onSortChange(option.id)}
                  >
                    {option.label}
                    {option.id === sort && (
                      <Check aria-hidden="true" className="ml-auto" />
                    )}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {books.length > 0 ? (
        <div
          role="list"
          aria-label={`${label} book list`}
          className={cn(
            "min-h-0 flex-1 overflow-y-auto",
            layout === "grid"
              ? "grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] content-start gap-2 p-2.5"
              : "flex flex-col gap-1 p-2"
          )}
        >
          {books.map((book) => (
            <BookCard
              key={book.id}
              book={book}
              layout={layout}
              selected={selectedId === book.id}
              onSelect={() => onSelect(book.id)}
            />
          ))}
        </div>
      ) : (
        <Empty className="min-h-0 flex-1 border-0 p-6">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SearchX aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>No books found</EmptyTitle>
            <EmptyDescription>
              {trimmedQuery
                ? "Try a different search term or clear the search."
                : "Books added to this shelf will appear here."}
            </EmptyDescription>
          </EmptyHeader>
          {trimmedQuery && (
            <EmptyContent>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onQueryChange("")}
              >
                Clear search
              </Button>
            </EmptyContent>
          )}
        </Empty>
      )}
    </section>
  )
}
