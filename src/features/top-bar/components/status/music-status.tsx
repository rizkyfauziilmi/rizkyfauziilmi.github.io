import * as React from "react"
import { Eye, EyeOff, LogOut, Music, WifiOff } from "lucide-react"

import { MusicEqualizerBars } from "@/components/music/music-equalizer-bars"
import { MusicSeekSlider } from "@/components/music/music-seek-slider"
import { MusicTransportControls } from "@/components/music/music-transport-controls"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import { useWifiConnected } from "@/hooks/use-wifi-connected"
import { formatMusicTime } from "@/lib/music/format"
import { getTrack } from "@/lib/music/tracks"
import { cn } from "@/lib/utils"
import { useMusicPlaybackStore } from "@/store/music-playback"
import { useMusicStore } from "@/store/music"
import { useOsdUiStore } from "@/store/osd"
import { useWindowStore } from "@/store/windows"

/**
 * Compact now-playing tray with a popover to exit Music. It appears only once
 * the current active episode's first playback has passed its Now Playing OSD.
 */
export function MusicStatus({ className }: { className?: string }) {
  const currentId = useMusicStore((state) => state.currentId)
  const sessionActive = useMusicStore((state) => state.active)
  const musicTrayPhase = useOsdUiStore((state) => state.musicTrayPhase)
  const status = useMusicPlaybackStore((state) => state.status)
  const currentTime = useMusicPlaybackStore((state) => state.currentTime)
  const duration = useMusicPlaybackStore((state) => state.duration)
  const wifiConnected = useWifiConnected()
  const [open, setOpen] = React.useState(false)
  const hasVisibleMusicWindow = useWindowStore((state) =>
    Object.values(state.windows).some(
      (win) => win.appId === "music" && !win.minimized
    )
  )
  const track = getTrack(currentId)
  if (!track || !sessionActive || musicTrayPhase !== "visible") return null

  const playing =
    wifiConnected && (status === "playing" || status === "loading")
  const total = duration > 0 ? duration : track.duration

  const toggleMusicWindows = () => {
    setOpen(false)
    useWindowStore.getState().toggleAppMinimize("music")
  }

  const exitMusic = () => {
    setOpen(false)
    useWindowStore.getState().quitApp("music")
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={`Now playing: ${track.title} by ${track.artist}`}
            title={`${track.title} — ${track.artist}${wifiConnected ? "" : " · Offline"}`}
            className={cn(
              "h-7 w-full max-w-48 min-w-0 justify-start gap-1.5 px-2 text-xs",
              className
            )}
          />
        }
      >
        {wifiConnected ? (
          <Music aria-hidden="true" className="size-3.5 shrink-0" />
        ) : (
          <WifiOff aria-hidden="true" className="size-3.5 shrink-0 text-rose" />
        )}
        <span className="truncate">{track.title}</span>
        <span className="hidden truncate text-[10px] text-muted-foreground xl:inline">
          {track.artist}
        </span>
        <MusicEqualizerBars playing={playing} className="text-primary" />
      </PopoverTrigger>
      <PopoverContent align="center" sideOffset={16} className="w-72 gap-3">
        <PopoverTitle className="sr-only">Music</PopoverTitle>
        <div className="flex min-w-0 items-center gap-2">
          <MusicEqualizerBars playing={playing} className="text-primary" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{track.title}</p>
            <p className="truncate text-xs text-muted-foreground">
              {track.artist} · {track.mood}
            </p>
          </div>
        </div>
        {!wifiConnected && (
          <Alert className="border-rose/25 bg-rose/5 px-2.5 py-2">
            <WifiOff aria-hidden="true" className="text-rose" />
            <AlertTitle className="text-xs">Offline · paused</AlertTitle>
            <AlertDescription className="text-[11px]">
              Connect to Wi-Fi from Control Center to start playback.
            </AlertDescription>
          </Alert>
        )}
        <MusicSeekSlider showTimes={false} />
        <div className="flex items-center justify-between gap-2">
          <MusicTransportControls size="sm" showModes={false} />
          <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
            {formatMusicTime(currentTime)} / {formatMusicTime(total)}
          </span>
        </div>
        <Button
          type="button"
          variant="outline"
          className="w-full justify-start"
          onClick={toggleMusicWindows}
        >
          {hasVisibleMusicWindow ? (
            <EyeOff aria-hidden="true" />
          ) : (
            <Eye aria-hidden="true" />
          )}
          {hasVisibleMusicWindow ? "Hide Music" : "Show Music"}
        </Button>
        <Button
          type="button"
          variant="destructive"
          className="w-full justify-start"
          onClick={exitMusic}
        >
          <LogOut aria-hidden="true" />
          Exit Music
        </Button>
      </PopoverContent>
    </Popover>
  )
}
