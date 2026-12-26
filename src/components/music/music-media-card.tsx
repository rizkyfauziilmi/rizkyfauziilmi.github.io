import { WifiOff } from "lucide-react"

import { MusicArtwork } from "@/components/music/music-artwork"
import { MusicEqualizerBars } from "@/components/music/music-equalizer-bars"
import { MusicSeekSlider } from "@/components/music/music-seek-slider"
import { MusicTransportControls } from "@/components/music/music-transport-controls"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { useWifiConnected } from "@/hooks/use-wifi-connected"
import { formatMusicTime } from "@/lib/music/format"
import { getTrack } from "@/lib/music/tracks"
import { useMusicPlaybackStore } from "@/store/music-playback"
import { useMusicStore } from "@/store/music"
import { useWindowStore } from "@/store/windows"

/** Floating now-playing card shown below the control center panel. */
export function MusicMediaCard() {
  const currentId = useMusicStore((state) => state.currentId)
  const sessionActive = useMusicStore((state) => state.active)
  const currentTime = useMusicPlaybackStore((state) => state.currentTime)
  const duration = useMusicPlaybackStore((state) => state.duration)
  const status = useMusicPlaybackStore((state) => state.status)
  const wifiConnected = useWifiConnected()
  const track = getTrack(currentId)

  if (!track || !sessionActive) return null
  const playing =
    wifiConnected && (status === "playing" || status === "loading")
  const total = duration > 0 ? duration : track.duration
  const openMusic = () => useWindowStore.getState().openOrFocusApp("music")

  return (
    <Card variant="panel" data-slot="music-media-card" className="w-full">
      <CardContent className="flex flex-col gap-2.5">
        <div className="flex items-center gap-2.5">
          <Button
            variant="ghost"
            size="icon-lg"
            shape="rounded"
            className="size-11 shrink-0 overflow-hidden p-0"
            aria-label="Open Music"
            onClick={openMusic}
          >
            <MusicArtwork
              track={track}
              decorative
              className="size-11 rounded-lg"
            />
          </Button>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium">{track.title}</div>
            <div className="truncate text-xs text-muted-foreground">
              {track.artist} · {track.mood}
            </div>
          </div>
          <MusicEqualizerBars playing={playing} className="text-primary" />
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
      </CardContent>
    </Card>
  )
}
