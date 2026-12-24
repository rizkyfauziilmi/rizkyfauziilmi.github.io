import * as React from "react"

import type { Book } from "@/lib/library/books"
import { cn } from "@/lib/utils"

const COVER_TONES = [
  "from-mint/30 via-card to-sky/20",
  "from-sky/25 via-card to-violet/20",
  "from-violet/25 via-card to-rose/20",
  "from-rose/25 via-card to-mint/20",
  "from-mint/20 via-card to-violet/25",
  "from-amber-200/40 via-card to-rose/20 dark:from-amber-500/15 dark:to-rose/15",
]

function coverTone(id: string) {
  let hash = 0
  for (let index = 0; index < id.length; index++) {
    hash = (hash * 31 + id.charCodeAt(index)) >>> 0
  }
  return COVER_TONES[hash % COVER_TONES.length]
}

type BookCoverProps = {
  book: Pick<Book, "id" | "title" | "author" | "coverUrl">
  className?: string
}

/** Book cover image with a deterministic typographic fallback when loading fails. */
export function BookCover({ book, className }: BookCoverProps) {
  const [failed, setFailed] = React.useState(false)

  if (failed) {
    return (
      <div
        role="img"
        aria-label={`${book.title} by ${book.author}`}
        className={cn(
          "flex aspect-[2/3] w-full flex-col justify-between overflow-hidden rounded-md border border-border/70 bg-linear-to-br p-2.5 text-left shadow-sm",
          coverTone(book.id),
          className
        )}
      >
        <span
          aria-hidden="true"
          className="font-mono text-[8px] tracking-[0.18em] text-muted-foreground uppercase"
        >
          Library
        </span>
        <span
          aria-hidden="true"
          className="line-clamp-4 font-heading text-[11px] leading-snug font-semibold text-foreground"
        >
          {book.title}
        </span>
        <span
          aria-hidden="true"
          className="line-clamp-2 text-[9px] leading-snug text-muted-foreground"
        >
          {book.author}
        </span>
      </div>
    )
  }

  return (
    <img
      src={book.coverUrl}
      alt={`${book.title} by ${book.author}`}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={cn(
        "aspect-[2/3] w-full rounded-md border border-border/70 bg-muted object-cover shadow-sm",
        className
      )}
    />
  )
}
