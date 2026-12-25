import { cn } from "@/lib/utils"
import type { MusicTrack } from "@/lib/music/tracks"

type MusicArtworkProps = {
  track: MusicTrack
  className?: string
  /** Decorative covers are hidden from assistive tech when a title is nearby. */
  decorative?: boolean
}

/** Procedural gradient cover art derived from the track palette. */
export function MusicArtwork({
  track,
  className,
  decorative = false,
}: MusicArtworkProps) {
  const { artwork } = track
  const accessibility = decorative
    ? { "aria-hidden": true as const }
    : { role: "img", "aria-label": `Cover art for ${track.title}` }
  return (
    <div
      {...accessibility}
      data-slot="music-artwork"
      className={cn(
        "@container relative aspect-square shrink-0 overflow-hidden rounded-xl select-none",
        className
      )}
      style={{
        backgroundImage: `radial-gradient(circle at 78% 18%, ${artwork.accent}cc 0%, transparent 38%), radial-gradient(circle at 16% 86%, ${artwork.via} 0%, transparent 58%), linear-gradient(140deg, ${artwork.from} 0%, ${artwork.via} 54%, ${artwork.to} 100%)`,
      }}
    >
      <span className="absolute inset-[16%] rounded-full border border-white/25 bg-black/15 shadow-[inset_0_0_24px_rgba(0,0,0,0.38)]" />
      <span className="absolute inset-[39%] rounded-full border border-white/45 bg-black/35" />
      <span className="absolute inset-[47%] rounded-full bg-white/65" />
      <span className="absolute top-[10%] left-[12%] hidden text-[8px] leading-tight font-semibold tracking-[0.16em] text-white/80 uppercase @[72px]:block">
        {track.mood}
      </span>
    </div>
  )
}
