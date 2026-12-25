import { MusicArtwork } from "@/components/music/music-artwork"
import { MusicEqualizerBars } from "@/components/music/music-equalizer-bars"
import { MusicTransportControls } from "@/components/music/music-transport-controls"
import { getTrack } from "@/lib/music/tracks"
import { useMusicPlaybackStore } from "@/store/music-playback"
import { useMusicStore } from "@/store/music"

/** Track artwork, metadata, and transport shown inside the media OSD card. */
export function NowPlayingOsd() {
  const currentId = useMusicStore((state) => state.currentId)
  const status = useMusicPlaybackStore((state) => state.status)
  const track = getTrack(currentId)
  if (!track) return null

  return (
    <>
      <MusicArtwork track={track} decorative className="size-11 rounded-lg" />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-sm leading-tight font-medium">
            {track.title}
          </span>
          <MusicEqualizerBars
            playing={status === "playing"}
            className="shrink-0 text-primary"
          />
        </div>
        <span className="truncate text-xs text-muted-foreground">
          {track.artist} · Now Playing
        </span>
      </div>
      <MusicTransportControls size="sm" showModes={false} />
    </>
  )
}
