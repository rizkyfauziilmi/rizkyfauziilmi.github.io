import {
  LoaderCircle,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import type { RepeatMode } from "@/lib/music/queue"
import { cn } from "@/lib/utils"
import { useMusicPlaybackStore } from "@/store/music-playback"
import { useMusicStore } from "@/store/music"

const REPEAT_LABELS: Record<RepeatMode, string> = {
  off: "Enable repeat",
  all: "Repeat all",
  one: "Repeat one",
}

type MusicTransportControlsProps = {
  size?: "sm" | "default" | "lg"
  /** Hide shuffle/repeat for compact surfaces like the OSD and media card. */
  showModes?: boolean
  className?: string
}

/** Playback controls shared by the Music app, OSD, and control-center card. */
export function MusicTransportControls({
  size = "default",
  showModes = true,
  className,
}: MusicTransportControlsProps) {
  const status = useMusicPlaybackStore((state) => state.status)
  const togglePlay = useMusicPlaybackStore((state) => state.togglePlay)
  const next = useMusicPlaybackStore((state) => state.next)
  const previous = useMusicPlaybackStore((state) => state.previous)
  const shuffle = useMusicStore((state) => state.shuffle)
  const repeat = useMusicStore((state) => state.repeat)
  const toggleShuffle = useMusicStore((state) => state.toggleShuffle)
  const cycleRepeat = useMusicStore((state) => state.cycleRepeat)

  const active = status === "playing" || status === "loading"
  const secondarySize =
    size === "lg" ? "icon-lg" : size === "sm" ? "icon-sm" : "icon"
  const playSize =
    size === "lg" ? "icon-lg" : size === "sm" ? "icon" : "icon-lg"
  const PlayIcon = status === "loading" ? LoaderCircle : active ? Pause : Play

  return (
    <div
      role="group"
      aria-label="Playback controls"
      className={cn("flex items-center gap-1", className)}
    >
      {showModes && (
        <Button
          variant={shuffle ? "secondary" : "ghost"}
          size={secondarySize}
          shape="circle"
          aria-label="Shuffle"
          aria-pressed={shuffle}
          onClick={() => toggleShuffle()}
        >
          <Shuffle />
        </Button>
      )}
      <Button
        variant="ghost"
        size={secondarySize}
        shape="circle"
        aria-label="Previous track"
        onClick={previous}
      >
        <SkipBack />
      </Button>
      <Button
        variant="default"
        size={playSize}
        shape="circle"
        aria-label={active ? "Pause" : "Play"}
        onClick={togglePlay}
        className={cn(size === "lg" && "size-11")}
      >
        <PlayIcon
          className={cn(status === "loading" && "motion-safe:animate-spin")}
        />
      </Button>
      <Button
        variant="ghost"
        size={secondarySize}
        shape="circle"
        aria-label="Next track"
        onClick={next}
      >
        <SkipForward />
      </Button>
      {showModes && (
        <Button
          variant={repeat !== "off" ? "secondary" : "ghost"}
          size={secondarySize}
          shape="circle"
          aria-label={REPEAT_LABELS[repeat]}
          aria-pressed={repeat !== "off"}
          onClick={cycleRepeat}
        >
          {repeat === "one" ? <Repeat1 /> : <Repeat />}
        </Button>
      )}
    </div>
  )
}
