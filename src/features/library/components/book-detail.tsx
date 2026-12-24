import { ArrowLeft, BookOpen, ExternalLink } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Separator } from "@/components/ui/separator"
import { BookCover } from "@/features/library/components/book-cover"
import { RatingStars } from "@/features/library/components/rating-stars"
import type { Book } from "@/lib/library/books"
import { BOOK_STATUS_LABELS, splitParagraphs } from "@/lib/library/library"

type BookDetailProps = {
  book: Book | null
  onBack: () => void
}

/** Reader-style detail pane with cover, metadata, synopsis, review, and source link. */
export function BookDetail({ book, onBack }: BookDetailProps) {
  if (!book) {
    return (
      <Empty className="h-full flex-1 border-0 bg-card">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <BookOpen aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>Select a book</EmptyTitle>
          <EmptyDescription>
            Choose a book from the catalog to read its synopsis and review.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  const reading = book.status === "reading"
  const synopsis = splitParagraphs(book.synopsis)
  const review = book.review ? splitParagraphs(book.review) : []

  return (
    <article className="flex h-full min-h-0 flex-col bg-card">
      <div className="flex shrink-0 items-center gap-2 border-b border-border/70 px-3 py-2 @2xl/library:hidden">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onBack}
          aria-label="Back to book list"
        >
          <ArrowLeft aria-hidden="true" />
          Back
        </Button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 p-4 @md/library:p-5">
          <header className="flex flex-col gap-4 @md/library:flex-row @md/library:items-start">
            <BookCover
              key={book.id}
              book={book}
              className="w-28 shrink-0 shadow-md @md/library:w-32"
            />
            <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant={reading ? "default" : "secondary"}>
                  {BOOK_STATUS_LABELS[book.status]}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  {book.year}
                </span>
              </div>
              <h2 className="font-heading text-lg leading-snug font-semibold tracking-tight text-balance">
                {book.title}
              </h2>
              <p className="text-sm text-muted-foreground">{book.author}</p>
              <RatingStars rating={book.rating} />
              <Button
                nativeButton={false}
                variant="outline"
                size="sm"
                className="mt-1"
                render={<a href={book.href} target="_blank" rel="noreferrer" />}
              >
                <ExternalLink aria-hidden="true" />
                View on Goodreads{" "}
                <span className="sr-only">(opens in a new tab)</span>
              </Button>
            </div>
          </header>

          <section aria-label="Synopsis" className="flex flex-col gap-2">
            <h3 className="font-mono text-[10px] tracking-[0.16em] text-muted-foreground uppercase">
              Synopsis
            </h3>
            <div className="flex flex-col gap-3 text-sm leading-relaxed text-foreground/90">
              {synopsis.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
          </section>

          <Separator />

          <section aria-label="My review" className="flex flex-col gap-2">
            <h3 className="font-mono text-[10px] tracking-[0.16em] text-muted-foreground uppercase">
              My review
            </h3>
            {review.length > 0 ? (
              <div className="flex flex-col gap-3 text-sm leading-relaxed text-foreground/90">
                {review.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
            ) : (
              <p className="text-sm leading-relaxed text-muted-foreground">
                {reading
                  ? "Still reading — a review will appear here once I finish."
                  : "No review yet."}
              </p>
            )}
          </section>
        </div>
      </div>
    </article>
  )
}
