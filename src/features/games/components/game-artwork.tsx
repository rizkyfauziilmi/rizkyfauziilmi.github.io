import { Gamepad2 } from "lucide-react"

import type { Game } from "@/lib/games/catalog"
import { cn } from "@/lib/utils"

const ARTWORK_TONES = [
  "from-rose/30 via-card to-sky/20",
  "from-sky/30 via-card to-mint/20",
  "from-violet/30 via-card to-rose/20",
  "from-mint/30 via-card to-violet/20",
  "from-rose/25 via-card to-mint/25",
] as const

/** Returns the stable gradient fallback for a game's local artwork. */
export function artworkTone(seed: string) {
  let hash = 0
  for (let index = 0; index < seed.length; index++) {
    hash = (hash * 31 + seed.charCodeAt(index)) >>> 0
  }
  return ARTWORK_TONES[hash % ARTWORK_TONES.length]
}

/** Returns the deterministic seed used for generated game artwork. */
export function gameArtworkSeed(game: Game) {
  return game.kind === "steam" ? String(game.appId) : game.title
}

type GameArtworkFallbackProps = {
  game: Game
  label: string
}

/** Local gradient/initial fallback used when remote cover art is unavailable. */
export function GameArtworkFallback({ game, label }: GameArtworkFallbackProps) {
  return (
    <div
      role="img"
      aria-label={label}
      className={cn(
        "flex h-full w-full flex-col justify-between bg-linear-to-br p-2 text-foreground",
        artworkTone(gameArtworkSeed(game))
      )}
    >
      <Gamepad2
        aria-hidden="true"
        className="size-3.5 shrink-0 text-muted-foreground"
      />
      <div className="flex items-end justify-between gap-1">
        <span
          aria-hidden="true"
          className="line-clamp-2 font-heading text-[10px] leading-tight font-semibold text-foreground/80"
        >
          {game.title}
        </span>
        <span
          aria-hidden="true"
          className="font-heading text-lg leading-none font-semibold text-foreground/20"
        >
          {game.title.charAt(0).toUpperCase()}
        </span>
      </div>
    </div>
  )
}
