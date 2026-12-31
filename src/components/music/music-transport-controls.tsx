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
import { useWifiConnected } from "@/hooks/use-wifi-connected"
import type { RepeatMode } from "@/lib/music/queue"
import { cn } from "@/lib/utils"
import { useMusicPlaybackStore } from "@/store/music-playback"
import { useMusicStore } from "@/store/music"

const REPEAT_LABELS: Record<RepeatMode, string> = {
  off: "Enable loop",
  once: "Loop once",
  full: "Loop full",
}

type MusicTransportControlsProps = {
  size?: "sm" | "default" | "lg"
  /** Hide shuffle/repeat for compact surfaces like the OSD and media card. */
  showModes?: boolean
  /** `plain` drops the filled play button for inline top-bar use. */
  appearance?: "default" | "plain"
  className?: string
}

/** Playback controls shared by the Music app, OSD, and control-center card. */
export function MusicTransportControls({
  size = "default",
  showModes = true,
  appearance = "default",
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
  const wifiConnected = useWifiConnected()

  const plain = appearance === "plain"
  const active = wifiConnected && (status === "playing" || status === "loading")
  const playbackDisabled = !wifiConnected
  const disabledTitle = playbackDisabled
    ? "Connect to Wi-Fi to play"
    : undefined
  const secondarySize =
    size === "lg" ? "icon-lg" : size === "sm" ? "icon-sm" : "icon"
  const playSize = plain || size === "sm" ? "icon" : "icon-lg"
  const PlayIcon =
    active && status === "loading" ? LoaderCircle : active ? Pause : Play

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
        disabled={playbackDisabled}
        title={disabledTitle}
        onClick={previous}
      >
        <SkipBack />
      </Button>
      <Button
        variant={plain ? "ghost" : "default"}
        size={playSize}
        shape="circle"
        aria-label={active ? "Pause" : "Play"}
        disabled={playbackDisabled}
        title={disabledTitle}
        onClick={togglePlay}
        className={cn(
          size === "lg" && "size-11",
          plain && "size-7 [&_svg]:size-3.5"
        )}
      >
        <PlayIcon
          className={cn(
            active && status === "loading" && "motion-safe:animate-spin"
          )}
        />
      </Button>
      <Button
        variant="ghost"
        size={secondarySize}
        shape="circle"
        aria-label="Next track"
        disabled={playbackDisabled}
        title={disabledTitle}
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
          {repeat === "once" ? <Repeat1 /> : <Repeat />}
        </Button>
      )}
    </div>
  )
}
