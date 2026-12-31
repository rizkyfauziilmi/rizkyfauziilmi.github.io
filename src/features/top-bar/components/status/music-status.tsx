import * as React from "react"
import { Eye, EyeOff, LogOut, WifiOff } from "lucide-react"

import { MusicArtwork } from "@/components/music/music-artwork"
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
import { getTrack } from "@/lib/music/tracks"
import { cn } from "@/lib/utils"
import { useMusicPlaybackStore } from "@/store/music-playback"
import { useMusicStore } from "@/store/music"
import { useOsdUiStore } from "@/store/osd"
import { useWindowStore } from "@/store/windows"

/**
 * Compact Music tray showing a live equalizer and label. Clicking opens the
 * now-playing card with cover art, metadata, transport, and seek slider. It
 * appears only after the current Music episode's first Now Playing OSD ends.
 */
export function MusicStatus({ className }: { className?: string }) {
  const currentId = useMusicStore((state) => state.currentId)
  const sessionActive = useMusicStore((state) => state.active)
  const musicTrayPhase = useOsdUiStore((state) => state.musicTrayPhase)
  const status = useMusicPlaybackStore((state) => state.status)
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

  const openMusic = () => {
    useWindowStore.getState().openOrFocusApp("music")
  }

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
            className={cn("h-7 gap-1.5 rounded-full px-2.5 text-xs", className)}
          />
        }
      >
        <span className="max-w-36 truncate">{track.title}</span>
        <span
          aria-hidden="true"
          className="size-1 shrink-0 rounded-full bg-muted-foreground/70"
        />
        <MusicEqualizerBars
          playing={playing}
          className="h-4 text-primary [&>span]:w-0.5"
        />
      </PopoverTrigger>
      <PopoverContent
        align="center"
        sideOffset={16}
        className="w-[21rem] max-w-[calc(100vw-1rem)] gap-3 p-3"
      >
        <PopoverTitle className="sr-only">Music</PopoverTitle>
        {!wifiConnected && (
          <Alert className="border-rose/25 bg-rose/5 px-2.5 py-2">
            <WifiOff aria-hidden="true" className="text-rose" />
            <AlertTitle className="text-xs">Offline · paused</AlertTitle>
            <AlertDescription className="text-[11px]">
              Connect to Wi-Fi from Control Center to start playback.
            </AlertDescription>
          </Alert>
        )}
        <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-stretch gap-3">
          <Button
            type="button"
            variant="ghost"
            aria-label="Open Music"
            title="Open Music"
            className="relative h-auto w-full shrink-0 self-stretch overflow-hidden rounded-xl p-0"
            onClick={openMusic}
          >
            <MusicArtwork
              track={track}
              decorative
              className="absolute inset-0 aspect-auto size-full rounded-xl"
            />
          </Button>
          <div className="flex min-h-24 min-w-0 flex-col gap-1.5">
            <p className="truncate text-base leading-tight font-semibold">
              {track.title}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {track.artist} · {track.mood}
            </p>
            <MusicTransportControls
              size="sm"
              showModes={false}
              className="mt-auto w-full justify-between"
            />
          </div>
        </div>
        <MusicSeekSlider />
        <div
          data-slot="music-card-actions"
          className="flex items-center gap-1.5"
        >
          <Button
            type="button"
            variant="ghost"
            size="xs"
            className="flex-1 justify-center"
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
            size="xs"
            className="flex-1 justify-center"
            onClick={exitMusic}
          >
            <LogOut aria-hidden="true" />
            Exit Music
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
