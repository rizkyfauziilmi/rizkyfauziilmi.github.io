import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import type { HobbyEntry, ReadBook } from "../../data";
import { TuiHints } from "../shared";

interface HobbyDetailProps {
  entry: HobbyEntry;
  onBack: () => void;
}

function BookCover({ book }: { book: ReadBook }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        aria-hidden
        className="flex aspect-2/3 w-20 shrink-0 items-center justify-center border border-border p-1 text-center font-mono text-[0.6rem] text-muted-foreground"
      >
        {book.title}
      </div>
    );
  }

  return (
    <img
      src={book.coverUrl}
      alt={`${book.title} cover`}
      loading="lazy"
      onError={() => setFailed(true)}
      className="aspect-2/3 w-20 shrink-0 border object-cover"
    />
  );
}

export function HobbyDetail({ entry, onBack }: HobbyDetailProps) {
  const title =
    entry.kind === "drawing" ? entry.image.caption : entry.book.title;

  return (
    <section
      data-slot="hobby-tui"
      data-view="detail"
      aria-label={`${title} details`}
      className="flex h-full min-h-0 flex-col gap-3 py-1"
    >
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <div className="font-mono text-sm">
            <span className="text-primary">~/hobby/</span>
            <span>{entry.hobbyTitle}</span>
          </div>
          <TuiHints variant="view" />
        </div>
        <Button
          type="button"
          variant="tui"
          size="tui"
          onClick={onBack}
          data-tui-interactive=""
        >
          back to list
        </Button>
      </header>

      <ScrollArea className="min-h-0 flex-1">
        <article data-slot="hobby-detail" className="flex flex-col gap-4 pb-4">
          {entry.kind === "drawing" ? (
            <>
              <div>
                <h2 className="font-mono text-lg text-foreground">
                  {entry.image.caption}
                </h2>
                <p className="mt-2 max-w-prose text-sm text-muted-foreground">
                  {entry.image.alt}
                </p>
              </div>
              <a
                href={entry.image.href ?? entry.image.src}
                target="_blank"
                rel="noreferrer"
                data-tui-interactive=""
                aria-label={`Open ${entry.image.caption}`}
              >
                <img
                  src={entry.image.src}
                  alt={entry.image.alt}
                  loading="lazy"
                  className="aspect-video w-full border object-cover"
                />
              </a>
            </>
          ) : (
            <>
              <div className="flex gap-3">
                <BookCover book={entry.book} />
                <div className="min-w-0 flex-1">
                  <h2 className="font-mono text-lg text-foreground">
                    {entry.book.title}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {entry.book.author} · {entry.book.year}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-1">
                    <Badge variant="tui">{entry.book.status}</Badge>
                    {entry.book.rating !== null && (
                      <span className="font-mono text-[0.65rem] text-muted-foreground">
                        {entry.book.rating}/5
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                {entry.book.synopsis}
              </p>
              <p className="text-sm">{entry.book.review}</p>
              {entry.book.href && (
                <a
                  href={entry.book.href}
                  target="_blank"
                  rel="noreferrer"
                  data-tui-interactive=""
                  className={cn(
                    buttonVariants({
                      variant: "tui-link",
                      size: "tui-link",
                    }),
                    "w-fit",
                  )}
                >
                  goodreads ↗
                </a>
              )}
            </>
          )}
        </article>
      </ScrollArea>
    </section>
  );
}
