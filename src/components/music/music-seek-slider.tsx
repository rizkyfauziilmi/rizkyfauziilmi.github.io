import * as React from "react"

import { Slider } from "@/components/ui/slider"
import { formatMusicTime } from "@/lib/music/format"
import { getTrack } from "@/lib/music/tracks"
import { cn } from "@/lib/utils"
import { useMusicPlaybackStore } from "@/store/music-playback"
import { useMusicStore } from "@/store/music"

function sliderNumber(value: number | readonly number[]): number {
  return Number(value)
}

function clampTime(value: number, max: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(max, Math.max(0, value))
}

type MusicSeekSliderProps = {
  showTimes?: boolean
  className?: string
}

/** Scrubbable track position; local state avoids seeking on every pointer move. */
export function MusicSeekSlider({
  showTimes = true,
  className,
}: MusicSeekSliderProps) {
  const currentId = useMusicStore((state) => state.currentId)
  const track = getTrack(currentId)
  const currentTime = useMusicPlaybackStore((state) => state.currentTime)
  const duration = useMusicPlaybackStore((state) => state.duration)
  const seek = useMusicPlaybackStore((state) => state.seek)
  const [scrubValue, setScrubValue] = React.useState<number | null>(null)

  const total = duration > 0 ? duration : (track?.duration ?? 1)
  const value = clampTime(scrubValue ?? currentTime, total)

  const handleChange = (next: number | readonly number[]) => {
    setScrubValue(clampTime(sliderNumber(next), total))
  }

  const handleCommit = (next: number | readonly number[]) => {
    const target = clampTime(sliderNumber(next), total)
    setScrubValue(null)
    seek(target)
  }

  return (
    <div className={cn("flex w-full items-center gap-2", className)}>
      <Slider
        className="min-w-0 flex-1"
        value={[value]}
        min={0}
        max={total}
        step={1}
        aria-label="Seek"
        onValueChange={handleChange}
        onValueCommitted={handleCommit}
      />
      {showTimes && (
        <span className="flex shrink-0 items-center gap-1 font-mono text-[10px] text-muted-foreground tabular-nums">
          <span>{formatMusicTime(value)}</span>
          <span aria-hidden="true">/</span>
          <span>{formatMusicTime(total)}</span>
        </span>
      )}
    </div>
  )
}
