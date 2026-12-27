import type { Ref } from "react"

import { MusicArtwork } from "@/components/music/music-artwork"
import { MusicEqualizerBars } from "@/components/music/music-equalizer-bars"
import { Button } from "@/components/ui/button"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
import { formatMusicTime } from "@/lib/music/format"
import type { MusicTrack } from "@/lib/music/tracks"
import { cn } from "@/lib/utils"

type MusicTrackRowProps = {
  track: MusicTrack
  active: boolean
  playing: boolean
  onSelect: () => void
  rowRef?: Ref<HTMLButtonElement>
}

/** Interactive track row shared by the Browse catalog and queue panel. */
export function MusicTrackRow({
  track,
  active,
  playing,
  onSelect,
  rowRef,
}: MusicTrackRowProps) {
  return (
    <Item
      variant="interactive"
      render={
        <Button
          ref={rowRef}
          type="button"
          variant="ghost"
          size="auto"
          aria-current={active ? "true" : undefined}
          onClick={onSelect}
        />
      }
      className={cn(
        "gap-3 p-2 text-left font-normal whitespace-normal",
        active && "bg-primary/5 ring-1 ring-primary/20"
      )}
    >
      <ItemMedia className="size-10 overflow-hidden rounded-lg">
        <MusicArtwork track={track} decorative className="size-10 rounded-lg" />
      </ItemMedia>
      <ItemContent className="min-w-0 gap-0.5">
        <ItemTitle className="max-w-full truncate">{track.title}</ItemTitle>
        <ItemDescription className="truncate text-xs">
          {track.artist} · {track.mood}
        </ItemDescription>
      </ItemContent>
      <ItemActions className="shrink-0 gap-2">
        {active && (
          <MusicEqualizerBars playing={playing} className="text-primary" />
        )}
        <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
          {formatMusicTime(track.duration)}
        </span>
      </ItemActions>
    </Item>
  )
}
