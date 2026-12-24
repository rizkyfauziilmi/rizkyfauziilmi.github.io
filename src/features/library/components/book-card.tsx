import { Star } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { BookCover } from "@/features/library/components/book-cover"
import type { Book } from "@/lib/library/books"
import { BOOK_STATUS_LABELS, type LibraryLayout } from "@/lib/library/library"
import { cn } from "@/lib/utils"

type BookCardProps = {
  book: Book
  selected: boolean
  layout?: LibraryLayout
  onSelect: () => void
}

function BookMeta({ book }: { book: Book }) {
  return (
    <>
      <Badge
        variant={book.status === "reading" ? "default" : "secondary"}
        className="h-4 px-1.5 text-[9px] tracking-wide uppercase"
      >
        {BOOK_STATUS_LABELS[book.status]}
      </Badge>
      {book.rating !== null && (
        <span className="flex items-center gap-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
          <Star
            aria-hidden="true"
            className="size-3 fill-amber-500 text-amber-500"
          />
          {book.rating.toFixed(1)}
        </span>
      )}
    </>
  )
}

/** Selectable book card in grid layout or compact Item row in list layout. */
export function BookCard({
  book,
  selected,
  layout = "grid",
  onSelect,
}: BookCardProps) {
  if (layout === "list") {
    return (
      <div role="listitem" className="min-w-0">
        <Item
          variant="interactive"
          size="sm"
          className={cn(
            "flex-nowrap justify-start gap-3 rounded-xl border px-2 py-2 text-left font-normal whitespace-normal",
            selected
              ? "border-primary/50 bg-primary/10 hover:bg-primary/15"
              : "border-transparent hover:border-border hover:bg-muted/60"
          )}
          render={
            <Button
              type="button"
              variant="ghost"
              size="auto"
              aria-current={selected ? "true" : undefined}
              onClick={onSelect}
            />
          }
        >
          <ItemMedia className="w-10 shrink-0">
            <BookCover book={book} />
          </ItemMedia>
          <ItemContent className="min-w-0 gap-1">
            <ItemTitle className="line-clamp-1 block w-full text-xs leading-snug font-semibold text-foreground">
              {book.title}
            </ItemTitle>
            <ItemDescription className="line-clamp-1 text-[11px]">
              {book.author}
            </ItemDescription>
            <span className="flex items-center justify-between gap-1.5">
              <BookMeta book={book} />
            </span>
          </ItemContent>
        </Item>
      </div>
    )
  }

  return (
    <div role="listitem" className="min-w-0">
      <Card
        size="sm"
        className={cn(
          "relative h-full gap-2 p-3 transition-colors",
          selected
            ? "bg-primary/10 ring-primary/50"
            : "hover:bg-muted/60 hover:ring-border"
        )}
      >
        <Button
          type="button"
          variant="ghost"
          size="auto"
          aria-current={selected ? "true" : undefined}
          aria-label={`${book.title} by ${book.author}`}
          onClick={onSelect}
          className="absolute inset-0 z-10 size-auto rounded-xl border-0 bg-transparent p-0 hover:bg-transparent focus-visible:ring-inset"
        />
        <div className="overflow-hidden rounded-md">
          <BookCover book={book} />
        </div>
        <CardHeader className="flex-1 gap-1 p-0">
          <CardTitle className="line-clamp-2 min-h-[2.75em] text-xs leading-snug font-semibold text-foreground">
            {book.title}
          </CardTitle>
          <CardDescription className="line-clamp-1 text-[11px]">
            {book.author}
          </CardDescription>
        </CardHeader>
        <CardFooter className="justify-between gap-1.5 border-t-0 bg-transparent px-0 pt-0 pb-3">
          <BookMeta book={book} />
        </CardFooter>
      </Card>
    </div>
  )
}
