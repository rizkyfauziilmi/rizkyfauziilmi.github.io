import * as React from "react"
import { Gamepad2 } from "lucide-react"

import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { GameArtworkFallback } from "@/features/games/components/game-artwork"
import type { Game } from "@/lib/games/catalog"
import { getGameKey } from "@/lib/games/games"
import { cn } from "@/lib/utils"

function RailArtwork({ game }: { game: Game }) {
  const [failed, setFailed] = React.useState(false)
  const src = game.kind === "steam" ? game.capsuleImage : null

  if (!src || failed) {
    return <GameArtworkFallback game={game} label={`${game.title} capsule`} />
  }

  return (
    <img
      src={src}
      alt={`${game.title} capsule`}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="h-full w-full object-cover"
    />
  )
}

type GameRailProps = {
  games: readonly Game[]
  selectedKey: string
  onSelect: (game: Game) => void
}

/** Left cover rail for switching the featured game in the library. */
export function GameRail({ games, selectedKey, onSelect }: GameRailProps) {
  return (
    <aside className="relative z-20 flex w-[4.5rem] shrink-0 flex-col items-center gap-2 border-r border-sidebar-border bg-sidebar px-2 py-3 text-sidebar-foreground">
      <div
        aria-hidden="true"
        className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-muted-foreground"
      >
        <Gamepad2 className="size-4" />
      </div>

      <ScrollArea className="min-h-0 w-full flex-1 [&_[data-slot=scroll-area-scrollbar]]:w-1.5 [&_[data-slot=scroll-area-thumb]]:bg-muted-foreground/30">
        <TooltipProvider>
          <nav
            aria-label="Game library"
            className="flex flex-col items-center gap-2 px-1 py-1"
          >
            {games.map((game) => {
              const key = getGameKey(game)
              const selected = key === selectedKey

              return (
                <Tooltip key={key}>
                  <TooltipTrigger
                    render={
                      <button
                        type="button"
                        aria-label={`Select ${game.title}`}
                        aria-pressed={selected}
                        onClick={() => onSelect(game)}
                        className={cn(
                          "relative block w-11 shrink-0 overflow-hidden rounded-md border bg-muted transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          selected
                            ? "border-primary ring-2 ring-primary ring-offset-2 ring-offset-sidebar"
                            : "border-border opacity-90 hover:border-ring hover:opacity-100"
                        )}
                      />
                    }
                  >
                    <span className="block aspect-[2/3] w-full overflow-hidden">
                      <RailArtwork game={game} />
                    </span>
                  </TooltipTrigger>
                  <TooltipContent
                    side="right"
                    sideOffset={8}
                    className="text-xs"
                  >
                    {game.title}
                  </TooltipContent>
                </Tooltip>
              )
            })}
          </nav>
        </TooltipProvider>
      </ScrollArea>

      <div
        aria-hidden="true"
        className="flex size-8 shrink-0 items-center justify-center rounded-full border border-sidebar-border bg-muted text-[10px] font-medium text-muted-foreground tabular-nums"
      >
        {games.length}
      </div>
    </aside>
  )
}
