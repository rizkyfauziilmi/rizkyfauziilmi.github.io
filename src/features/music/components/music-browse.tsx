import * as React from "react"
import { Search, SearchX, X } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
import { ScrollArea } from "@/components/ui/scroll-area"
import { MusicTrackRow } from "@/features/music/components/music-track-row"
import { useScrollToActiveTrack } from "@/features/music/hooks/use-scroll-active-track"
import { MUSIC_CREDIT, TRACKS } from "@/lib/music/tracks"
import { useMusicPlaybackStore } from "@/store/music-playback"
import { useMusicStore } from "@/store/music"

function matchesQuery(query: string, haystack: string): boolean {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return true
  const normalized = haystack.toLowerCase()
  return tokens.every((token) => normalized.includes(token))
}

/** Searchable catalog of every locally hosted track. */
export function MusicBrowse() {
  const [query, setQuery] = React.useState("")
  const currentId = useMusicStore((state) => state.currentId)
  const status = useMusicPlaybackStore((state) => state.status)
  const togglePlay = useMusicPlaybackStore((state) => state.togglePlay)
  const playTrack = useMusicPlaybackStore((state) => state.playTrack)
  const activeRef = useScrollToActiveTrack(currentId)

  const tracks = React.useMemo(
    () =>
      TRACKS.filter((track) =>
        matchesQuery(query, `${track.title} ${track.artist} ${track.mood}`)
      ),
    [query]
  )

  const selectTrack = (id: string) => {
    if (id === currentId) {
      togglePlay()
      return
    }
    playTrack(id)
  }

  return (
    <section
      aria-label="Browse tracks"
      className="flex h-full min-h-0 flex-col bg-background"
    >
      <div className="flex shrink-0 flex-col gap-2 border-b border-border/70 p-2.5">
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="min-w-0">
            <h2 className="truncate text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Browse
            </h2>
            <p className="truncate text-[11px] text-muted-foreground">
              {MUSIC_CREDIT}
            </p>
          </div>
          <Badge
            variant="secondary"
            className="h-5 min-w-5 justify-center px-1.5 text-[10px] font-normal tabular-nums"
          >
            {tracks.length}
          </Badge>
        </div>
        <InputGroup className="h-8">
          <InputGroupAddon align="inline-start">
            <Search aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search tracks"
            aria-label="Search tracks"
            autoComplete="off"
            className="[&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                variant="ghost"
                size="icon-xs"
                aria-label="Clear search"
                onClick={() => setQuery("")}
              >
                <X aria-hidden="true" />
              </InputGroupButton>
            </InputGroupAddon>
          )}
        </InputGroup>
      </div>

      {tracks.length > 0 ? (
        <ScrollArea className="min-h-0 flex-1">
          <div
            role="list"
            aria-label="Track catalog"
            className="flex flex-col gap-1 p-2"
          >
            {tracks.map((track) => (
              <MusicTrackRow
                key={track.id}
                track={track}
                active={track.id === currentId}
                playing={track.id === currentId && status === "playing"}
                onSelect={() => selectTrack(track.id)}
                rowRef={track.id === currentId ? activeRef : undefined}
              />
            ))}
          </div>
        </ScrollArea>
      ) : (
        <Empty className="min-h-0 flex-1 border-0 p-6">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SearchX aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>No tracks found</EmptyTitle>
            <EmptyDescription>
              Try a different search term or clear the search.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setQuery("")}
            >
              Clear search
            </Button>
          </EmptyContent>
        </Empty>
      )}
    </section>
  )
}
