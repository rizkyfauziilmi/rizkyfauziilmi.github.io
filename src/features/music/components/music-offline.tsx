import { Music2, WifiOff } from "lucide-react"

import { MusicArtwork } from "@/components/music/music-artwork"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { formatMusicTime } from "@/lib/music/format"
import { getTrack } from "@/lib/music/tracks"
import { getWifiConnectionStatus } from "@/lib/system/network"
import { useMusicPlaybackStore } from "@/store/music-playback"
import { useMusicStore } from "@/store/music"
import { useSettingsStore } from "@/store/settings"

const WAVEFORM_HEIGHTS = [
  "24%",
  "48%",
  "72%",
  "38%",
  "88%",
  "56%",
  "30%",
  "66%",
] as const

/** Music-specific offline view shown when Wi-Fi is required but unavailable. */
export function MusicOffline() {
  const wifi = useSettingsStore((state) => state.wifi)
  const wifiNetworkId = useSettingsStore((state) => state.wifiNetworkId)
  const currentId = useMusicStore((state) => state.currentId)
  const currentTime = useMusicPlaybackStore((state) => state.currentTime)
  const track = getTrack(currentId)
  const total = track?.duration ?? 0

  return (
    <div className="relative flex h-full min-h-0 items-center justify-center overflow-hidden bg-background p-4 text-foreground sm:p-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_22%_24%,color-mix(in_oklab,var(--violet)_18%,transparent),transparent_50%),radial-gradient(circle_at_80%_76%,color-mix(in_oklab,var(--sky)_14%,transparent),transparent_48%)]"
      />
      <Card className="relative w-full max-w-lg border border-border/70 bg-card/80 shadow-sm backdrop-blur-sm">
        <CardContent className="grid gap-5 sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)] sm:items-center">
          <div className="relative mx-auto w-40 sm:mx-0 sm:w-full">
            {track ? (
              <MusicArtwork
                track={track}
                className="w-full rounded-2xl shadow-md"
              />
            ) : (
              <div
                aria-hidden="true"
                className="flex aspect-square w-full items-center justify-center rounded-2xl bg-gradient-to-br from-violet/40 via-card to-sky/30"
              >
                <span className="flex size-[72%] items-center justify-center rounded-full border border-foreground/15 bg-foreground/10 shadow-inner">
                  <span className="size-[38%] rounded-full bg-card/80 ring-1 ring-foreground/10" />
                </span>
              </div>
            )}
            <span className="absolute -right-2 -bottom-2 flex size-9 items-center justify-center rounded-full border border-border bg-card shadow-sm">
              <WifiOff aria-hidden="true" className="size-4 text-rose" />
            </span>
          </div>

          <div className="flex min-w-0 flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className="gap-1.5 text-muted-foreground"
              >
                <WifiOff aria-hidden="true" className="size-3 text-rose" />
                {getWifiConnectionStatus({ wifi, wifiNetworkId })}
              </Badge>
              <Badge variant="secondary">Paused</Badge>
            </div>
            <div className="flex flex-col gap-1">
              <h2 className="font-heading text-xl font-medium tracking-tight">
                Signal lost mid-spin
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Music stays in the tray with your queue intact, but playback
                can&apos;t start until Wi-Fi reconnects from Control Center.
              </p>
            </div>
            {track ? (
              <div className="flex flex-col gap-2 rounded-xl border border-border/60 bg-background/55 p-3">
                <div className="flex items-center gap-2">
                  <Music2
                    aria-hidden="true"
                    className="size-3.5 shrink-0 text-primary"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {track.title}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {track.artist} · {track.mood}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div
                    aria-hidden="true"
                    className="flex h-6 flex-1 items-end gap-0.5"
                  >
                    {WAVEFORM_HEIGHTS.map((height, index) => (
                      <span
                        key={index}
                        className="flex-1 rounded-full bg-primary/25"
                        style={{ height }}
                      />
                    ))}
                  </div>
                  <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                    {formatMusicTime(currentTime)} / {formatMusicTime(total)}
                  </span>
                </div>
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-border/70 bg-background/40 p-3 text-xs text-muted-foreground">
                Pick a track again once you&apos;re back online.
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
