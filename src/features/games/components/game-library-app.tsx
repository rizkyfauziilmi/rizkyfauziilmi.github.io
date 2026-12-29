import * as React from "react"

import { ScrollArea } from "@/components/ui/scroll-area"
import { GameHero } from "@/features/games/components/game-hero"
import { GameRail } from "@/features/games/components/game-rail"
import { GAME_CATALOG, type Game } from "@/lib/games/catalog"
import { getGameKey } from "@/lib/games/games"

/** Launcher-style Game Library with a cover rail and full-height hero. */
export function GameLibraryApp() {
  const [selected, setSelected] = React.useState<Game>(GAME_CATALOG[0])
  const selectedKey = getGameKey(selected)

  return (
    <div className="@container/games relative flex h-full min-h-0 w-full overflow-hidden bg-background text-foreground">
      <GameRail
        games={GAME_CATALOG}
        selectedKey={selectedKey}
        onSelect={setSelected}
      />

      <main className="relative min-h-0 min-w-0 flex-1">
        <ScrollArea className="h-full [&_[data-slot=scroll-area-scrollbar]]:w-1.5 [&_[data-slot=scroll-area-thumb]]:bg-muted-foreground/30">
          <GameHero key={selectedKey} game={selected} />
        </ScrollArea>
      </main>
    </div>
  )
}
