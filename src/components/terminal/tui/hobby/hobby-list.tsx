import { useLayoutEffect, useRef } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { Kbd } from "@/components/ui/kbd";
import { ScrollArea } from "@/components/ui/scroll-area";
import { DRAWING_HOBBY_TITLE, DRAWING_NOTE, type HobbyEntry } from "../../data";
import { TuiHints } from "../shared";

interface HobbyListProps {
  entries: HobbyEntry[];
  selectedIndex: number;
  onSelect: (index: number, id: string) => void;
  onExit: () => void;
}

export function HobbyList({
  entries,
  selectedIndex,
  onSelect,
  onExit,
}: HobbyListProps) {
  const viewportRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    viewportRef.current
      ?.querySelector<HTMLElement>('[data-selected="true"]')
      ?.scrollIntoView?.({ block: "nearest" });
  }, [selectedIndex, viewportRef]);

  const groups: {
    title: string;
    description: string;
    items: { entry: HobbyEntry; index: number }[];
  }[] = [];
  for (const [index, entry] of entries.entries()) {
    const last = groups[groups.length - 1];
    if (last?.title === entry.hobbyTitle) {
      last.items.push({ entry, index });
    } else {
      groups.push({
        title: entry.hobbyTitle,
        description: entry.hobbyDescription,
        items: [{ entry, index }],
      });
    }
  }

  const hasDrawingEntries = entries.some(
    (entry) => entry.hobbyTitle === DRAWING_HOBBY_TITLE,
  );

  return (
    <section
      data-slot="hobby-tui"
      data-view="list"
      aria-label="Hobbies"
      className="flex h-full min-h-0 flex-col gap-2 py-1"
    >
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <div className="font-mono text-sm">
            <span className="text-primary">~/hobby</span>
            <span className="text-muted-foreground">
              {" "}
              — {entries.length} entries
            </span>
          </div>
          <TuiHints />
        </div>
        <Button
          type="button"
          variant="tui"
          size="tui"
          onClick={onExit}
          data-tui-interactive=""
        >
          back to terminal
        </Button>
      </header>

      <ScrollArea viewportRef={viewportRef} className="min-h-0 flex-1">
        <ItemGroup role="listbox" aria-label="Hobbies" className="gap-1">
          {!hasDrawingEntries && (
            <div
              role="group"
              aria-label={DRAWING_HOBBY_TITLE}
              className="flex flex-col gap-1"
            >
              <div className="px-1 pt-1">
                <div className="font-mono text-[0.65rem] tracking-wide text-primary uppercase">
                  {DRAWING_HOBBY_TITLE}
                </div>
                <p
                  data-slot="hobby-note"
                  className="mt-1 max-w-prose text-xs text-muted-foreground"
                >
                  {DRAWING_NOTE}
                </p>
              </div>
            </div>
          )}
          {groups.map((group) => (
            <div
              key={group.title}
              role="group"
              aria-label={group.title}
              className="flex flex-col gap-1"
            >
              <div className="px-1 pt-1">
                <div className="font-mono text-[0.65rem] tracking-wide text-primary uppercase">
                  {group.title}
                </div>
                <p className="mt-1 max-w-prose text-xs text-muted-foreground">
                  {group.description}
                </p>
              </div>
              {group.items.map(({ entry, index }) => {
                const selected = index === selectedIndex;
                const title =
                  entry.kind === "drawing"
                    ? entry.image.caption
                    : entry.book.title;
                const excerpt =
                  entry.kind === "drawing"
                    ? entry.image.alt
                    : entry.book.synopsis;
                const src =
                  entry.kind === "drawing"
                    ? entry.image.src
                    : entry.book.coverUrl;

                return (
                  <Item
                    key={entry.id}
                    variant="tui"
                    size="tui"
                    role="option"
                    aria-selected={selected}
                    data-selected={selected ? "true" : undefined}
                    data-tui-interactive=""
                    onClick={() => onSelect(index, entry.id)}
                    className="cursor-pointer"
                  >
                    <span
                      aria-hidden
                      className={
                        selected ? "w-3 text-primary" : "w-3 text-transparent"
                      }
                    >
                      ❯
                    </span>
                    <ItemMedia variant="tui" aria-hidden>
                      <img src={src} alt="" loading="lazy" />
                    </ItemMedia>
                    <ItemContent className="min-w-0">
                      <ItemTitle className="font-mono">{title}</ItemTitle>
                      <ItemDescription className="font-mono text-xs sm:text-[0.65rem]">
                        {excerpt}
                      </ItemDescription>
                      {entry.kind === "book" && (
                        <span className="font-mono text-xs text-muted-foreground sm:text-[0.65rem]">
                          {entry.book.author} · {entry.book.year}
                        </span>
                      )}
                    </ItemContent>
                    {entry.kind === "book" && (
                      <ItemActions className="ml-auto">
                        <Badge variant="tui">{entry.book.status}</Badge>
                      </ItemActions>
                    )}
                  </Item>
                );
              })}
            </div>
          ))}
        </ItemGroup>
      </ScrollArea>

      <p className="shrink-0 border-t border-border pt-2 text-xs text-muted-foreground">
        <span className="sm:hidden">
          Tap a row to select, tap again to inspect.
        </span>
        <span className="hidden sm:inline">
          Press <Kbd variant="tui">Enter</Kbd> to inspect the selected entry.
        </span>
      </p>
    </section>
  );
}
