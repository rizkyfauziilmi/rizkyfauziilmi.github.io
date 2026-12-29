import {
  Cherry,
  Crown,
  Fish,
  Flag,
  Ghost,
  Heart,
  Rocket,
  Star,
  Zap,
} from "lucide-react"

import type { ArcadeGameId } from "@/features/games/components/arcade/arcade-games"
import { cn } from "@/lib/utils"

const BRICK_TONES = [
  "bg-rose",
  "bg-sky",
  "bg-mint",
  "bg-violet",
  "bg-rose/75",
] as const

const TILE_VALUES = [2, 4, 0, 8, 16, 0, 2, 4, 0, 8, 4, 2, 2, 0, 16, 32]

const TILE_TONES = [
  "bg-card text-foreground",
  "bg-sky/25 text-foreground",
  "bg-mint/35 text-foreground",
  "bg-violet/35 text-foreground",
  "bg-primary text-primary-foreground",
] as const

const MINES = [
  null,
  "1",
  null,
  "2",
  null,
  "1",
  null,
  "flag",
  null,
  "1",
  null,
  "2",
  "1",
  null,
  null,
  "flag",
  "1",
  null,
  "2",
  null,
  "1",
  null,
  "1",
  null,
] as const

const MEMORY_CARDS = [
  { icon: Heart, tone: "text-rose" },
  { icon: Star, tone: "text-sky" },
  { icon: Ghost, tone: "text-violet" },
  { icon: Crown, tone: "text-mint" },
  { icon: Zap, tone: "text-rose" },
  { icon: Cherry, tone: "text-sky" },
  { icon: Fish, tone: "text-mint" },
  { icon: Rocket, tone: "text-violet" },
] as const

function BrickBasherPreview() {
  return (
    <div className="absolute inset-0 bg-linear-to-br from-rose/20 via-card to-sky/20">
      <div className="absolute inset-x-[12%] top-[16%] grid grid-cols-5 gap-1">
        {Array.from({ length: 15 }, (_, index) => (
          <span
            key={index}
            className={cn(
              "h-2 rounded-sm opacity-90",
              BRICK_TONES[index % BRICK_TONES.length]
            )}
          />
        ))}
      </div>
      <span className="absolute bottom-[16%] left-1/2 h-1.5 w-[24%] -translate-x-1/2 rounded-full bg-primary" />
      <span className="absolute top-[56%] left-[58%] size-2.5 rounded-full bg-foreground shadow-sm" />
    </div>
  )
}

function MergePreview() {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-violet/15 via-card to-sky/15">
      <div className="grid grid-cols-4 gap-1 rounded-lg border border-border/70 bg-inset p-1.5 shadow-sm">
        {TILE_VALUES.map((value, index) => (
          <span
            key={index}
            className={cn(
              "flex size-4 items-center justify-center rounded-[3px] text-[5px] font-semibold tabular-nums sm:size-5 sm:text-[6px]",
              value === 0
                ? "bg-muted/60"
                : TILE_TONES[Math.min(4, Math.log2(value) - 1)]
            )}
          >
            {value === 0 ? "" : value}
          </span>
        ))}
      </div>
    </div>
  )
}

function MinefieldPreview() {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-sky/15 via-card to-mint/15">
      <div className="grid grid-cols-5 gap-0.5 rounded-lg border border-border/70 bg-inset p-1.5 shadow-sm">
        {MINES.map((cell, index) => (
          <span
            key={index}
            className={cn(
              "flex size-4 items-center justify-center rounded-[3px] border border-border/60 font-mono text-[6px] font-semibold",
              cell === "flag"
                ? "bg-card text-rose"
                : cell
                  ? "bg-muted/70 text-sky"
                  : "bg-card"
            )}
          >
            {cell === "flag" ? (
              <Flag aria-hidden="true" className="size-2.5" />
            ) : (
              cell
            )}
          </span>
        ))}
      </div>
    </div>
  )
}

function SkyHopperPreview() {
  return (
    <div className="absolute inset-0 overflow-hidden bg-linear-to-b from-sky/30 via-card to-mint/20">
      <div className="absolute top-0 left-[18%] h-[36%] w-[12%] border-b-2 border-mint bg-mint/70" />
      <div className="absolute bottom-0 left-[18%] h-[28%] w-[12%] border-t-2 border-mint bg-mint/70" />
      <div className="absolute top-0 right-[20%] h-[48%] w-[12%] border-b-2 border-mint bg-mint/70" />
      <div className="absolute right-[20%] bottom-0 h-[24%] w-[12%] border-t-2 border-mint bg-mint/70" />
      <span className="absolute top-[44%] left-[46%] size-3.5 rounded-full border-2 border-background bg-primary shadow-md" />
      <div className="absolute inset-x-0 bottom-0 h-[4%] bg-mint/70" />
    </div>
  )
}

function MemoryPreview() {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-rose/15 via-card to-violet/15">
      <div className="grid grid-cols-4 gap-1">
        {MEMORY_CARDS.map((card, index) => {
          const Icon = card.icon
          return (
            <span
              key={index}
              className={cn(
                "flex size-4 items-center justify-center rounded-[3px] border sm:size-5",
                index < 4
                  ? "border-primary/40 bg-primary/10"
                  : "border-border/70 bg-card text-muted-foreground/50"
              )}
            >
              {index < 4 ? (
                <Icon
                  aria-hidden="true"
                  className={cn("size-2.5", card.tone)}
                />
              ) : (
                <span aria-hidden="true" className="text-[6px]">
                  ?
                </span>
              )}
            </span>
          )
        })}
      </div>
    </div>
  )
}

function PreviewContent({ game }: { game: ArcadeGameId }) {
  switch (game) {
    case "breakout":
      return <BrickBasherPreview />
    case "2048":
      return <MergePreview />
    case "minesweeper":
      return <MinefieldPreview />
    case "flappy":
      return <SkyHopperPreview />
    case "memory":
      return <MemoryPreview />
  }
}

/** Decorative mini game preview used on the arcade game list cards. */
export function ArcadeGamePreview({ game }: { game: ArcadeGameId }) {
  return (
    <div
      aria-hidden="true"
      data-arcade-preview={game}
      className="relative aspect-video w-full overflow-hidden border-b border-border bg-inset"
    >
      <PreviewContent game={game} />
    </div>
  )
}
