import { ListMusic, Volume1, Volume2, VolumeX } from "lucide-react"

import { MusicArtwork } from "@/components/music/music-artwork"
import { MusicEqualizerBars } from "@/components/music/music-equalizer-bars"
import { MusicSeekSlider } from "@/components/music/music-seek-slider"
import { MusicTransportControls } from "@/components/music/music-transport-controls"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Slider } from "@/components/ui/slider"
import { getTrack, MUSIC_CREDIT } from "@/lib/music/tracks"
import { cn } from "@/lib/utils"
import {
  useMusicPlaybackStore,
  type MusicPlaybackStatus,
} from "@/store/music-playback"
import { useMusicStore } from "@/store/music"

const STATUS_LABEL: Record<MusicPlaybackStatus, string> = {
  paused: "Paused",
  loading: "Loading",
  playing: "Playing",
  error: "Error",
}

function sliderNumber(value: number | readonly number[]): number {
  return Number(value)
}

type MusicPlayerBarProps = {
  compact: boolean
  queueOpen: boolean
  onToggleQueue: () => void
}

/**
 * Global footer media player for the Music app: current track metadata,
 * scrubbable seek, transport controls, independent player volume, status, and
 * the queue sidebar toggle.
 */
export function MusicPlayerBar({
  compact,
  queueOpen,
  onToggleQueue,
}: MusicPlayerBarProps) {
  const currentId = useMusicStore((state) => state.currentId)
  const playerVolume = useMusicStore((state) => state.playerVolume)
  const setPlayerVolume = useMusicStore((state) => state.setPlayerVolume)
  const status = useMusicPlaybackStore((state) => state.status)
  const error = useMusicPlaybackStore((state) => state.error)
  const track = getTrack(currentId)
  const active = status === "playing" || status === "loading"
  const VolumeIcon =
    playerVolume === 0 ? VolumeX : playerVolume < 50 ? Volume1 : Volume2

  return (
    <footer
      aria-label="Media player"
      data-slot="music-player"
      className="shrink-0 border-t border-border bg-card/60"
    >
      <div
        className={cn(
          "gap-x-3 gap-y-2 px-3 py-2",
          compact
            ? "flex flex-wrap items-center"
            : "grid grid-cols-3 items-center"
        )}
      >
        <div className="flex min-w-0 flex-1 basis-52 items-center gap-2.5">
          {track ? (
            <MusicArtwork
              track={track}
              decorative
              className="size-10 rounded-lg"
            />
          ) : (
            <div
              aria-hidden="true"
              className="size-10 shrink-0 rounded-lg bg-muted"
            />
          )}
          <div className="min-w-0 flex-1">
            <div className="flex min-w-0 items-center gap-1.5">
              <p className="truncate text-sm font-medium">
                {track?.title ?? "No track selected"}
              </p>
              <MusicEqualizerBars playing={active} className="text-primary" />
              <Badge
                variant={status === "error" ? "destructive" : "secondary"}
                className="h-4 shrink-0 px-1.5 text-[10px] font-normal"
              >
                {STATUS_LABEL[status]}
              </Badge>
            </div>
            {error ? (
              <p role="alert" className="truncate text-[11px] text-destructive">
                {error}
              </p>
            ) : (
              <p className="truncate text-[11px] text-muted-foreground">
                {track ? `${track.artist} · ${track.mood}` : MUSIC_CREDIT}
              </p>
            )}
          </div>
        </div>

        <div className="flex min-w-0 flex-1 basis-64 flex-col gap-1.5">
          <MusicSeekSlider />
          <MusicTransportControls size="sm" className="justify-center" />
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2">
          <Popover>
            <PopoverTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  shape="circle"
                  aria-label="Player volume"
                  className="text-muted-foreground"
                />
              }
            >
              <VolumeIcon aria-hidden="true" />
            </PopoverTrigger>
            <PopoverContent
              side="top"
              align="center"
              sideOffset={8}
              className="w-auto items-center gap-2 p-3"
            >
              <PopoverTitle className="sr-only">Player volume</PopoverTitle>
              <div className="flex h-40 w-5 items-center justify-center">
                <Slider
                  orientation="vertical"
                  value={[playerVolume]}
                  min={0}
                  max={100}
                  step={1}
                  aria-label="Player volume"
                  onValueChange={(next) => setPlayerVolume(sliderNumber(next))}
                  className="flex h-full justify-center"
                />
              </div>
              <span className="text-xs text-muted-foreground tabular-nums">
                {playerVolume}%
              </span>
            </PopoverContent>
          </Popover>
          <Button
            type="button"
            variant={queueOpen ? "secondary" : "ghost"}
            size="sm"
            aria-expanded={queueOpen}
            aria-controls="music-queue-sidebar"
            onClick={onToggleQueue}
          >
            <ListMusic aria-hidden="true" />
            <span>Queue</span>
          </Button>
        </div>
      </div>
    </footer>
  )
}
