import { ListMusic, X } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { ScrollArea } from "@/components/ui/scroll-area"
import { MusicTrackRow } from "@/features/music/components/music-track-row"
import { useScrollToActiveTrack } from "@/features/music/hooks/use-scroll-active-track"
import { getTrack, MUSIC_CREDIT } from "@/lib/music/tracks"
import { useMusicPlaybackStore } from "@/store/music-playback"
import { useMusicStore } from "@/store/music"

type MusicQueuePanelProps = {
  onClose: () => void
}

/** Ordered playback queue with quick track selection. */
export function MusicQueuePanel({ onClose }: MusicQueuePanelProps) {
  const queue = useMusicStore((state) => state.queue)
  const currentId = useMusicStore((state) => state.currentId)
  const status = useMusicPlaybackStore((state) => state.status)
  const togglePlay = useMusicPlaybackStore((state) => state.togglePlay)
  const playTrack = useMusicPlaybackStore((state) => state.playTrack)
  const activeRef = useScrollToActiveTrack(currentId)

  const selectTrack = (id: string) => {
    if (id === currentId) {
      togglePlay()
      return
    }
    playTrack(id)
  }

  return (
    <section
      aria-label="Playback queue"
      className="flex h-full min-h-0 flex-col bg-background"
    >
      <div className="flex shrink-0 flex-col gap-1 border-b border-border/70 p-2.5">
        <div className="flex items-center gap-2 px-1">
          <h2 className="truncate text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Queue
          </h2>
          <Badge
            variant="secondary"
            className="h-5 min-w-5 justify-center px-1.5 text-[10px] font-normal tabular-nums"
          >
            {queue.length}
          </Badge>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Close queue"
            onClick={onClose}
            className="ml-auto"
          >
            <X aria-hidden="true" />
          </Button>
        </div>
        <p className="px-1 text-[11px] text-muted-foreground">{MUSIC_CREDIT}</p>
      </div>

      {queue.length > 0 ? (
        <ScrollArea className="min-h-0 flex-1">
          <div
            role="list"
            aria-label="Tracks in queue"
            className="flex flex-col gap-1 p-2"
          >
            {queue.map((id) => {
              const track = getTrack(id)
              if (!track) return null
              return (
                <MusicTrackRow
                  key={id}
                  track={track}
                  active={id === currentId}
                  playing={id === currentId && status === "playing"}
                  onSelect={() => selectTrack(id)}
                  rowRef={id === currentId ? activeRef : undefined}
                />
              )
            })}
          </div>
        </ScrollArea>
      ) : (
        <Empty className="min-h-0 flex-1 border-0 p-6">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ListMusic aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>Queue is empty</EmptyTitle>
            <EmptyDescription>
              Browse the catalog and pick a track to fill the queue.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </section>
  )
}
