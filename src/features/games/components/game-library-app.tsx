import * as React from "react"
import { AnimatePresence } from "motion/react"

import { ScrollArea } from "@/components/ui/scroll-area"
import { GameArcade } from "@/features/games/components/arcade/game-arcade"
import { GameHero } from "@/features/games/components/game-hero"
import { GameRail } from "@/features/games/components/game-rail"
import { GAME_CATALOG, type Game } from "@/lib/games/catalog"
import { getGameKey } from "@/lib/games/games"
import { useSettingsStore } from "@/store/settings"

/** Launcher-style Game Library with a cover rail, full-height hero, and full-screen arcade. */
export function GameLibraryApp() {
  const rootRef = React.useRef<HTMLDivElement>(null)
  const arcadeDisplayMode = useSettingsStore((state) => state.arcadeDisplayMode)
  const [selected, setSelected] = React.useState<Game>(GAME_CATALOG[0])
  const [arcadeOpen, setArcadeOpen] = React.useState(false)
  const selectedKey = getGameKey(selected)

  const handleSelect = (game: Game) => {
    setSelected(game)
    setArcadeOpen(false)
  }

  const handlePlayArcade = () => {
    const root = rootRef.current
    if (
      arcadeDisplayMode === "fullscreen" &&
      root &&
      typeof root.requestFullscreen === "function"
    ) {
      void root.requestFullscreen().catch(() => undefined)
    }
    setArcadeOpen(true)
  }

  return (
    <div
      ref={rootRef}
      className="@container/games relative flex h-full min-h-0 w-full overflow-hidden bg-background text-foreground"
    >
      {!arcadeOpen ? (
        <>
          <GameRail
            games={GAME_CATALOG}
            selectedKey={selectedKey}
            onSelect={handleSelect}
          />

          <main className="relative min-h-0 min-w-0 flex-1">
            <ScrollArea className="h-full [&_[data-slot=scroll-area-scrollbar]]:w-1.5 [&_[data-slot=scroll-area-thumb]]:bg-muted-foreground/30">
              <GameHero
                key={selectedKey}
                game={selected}
                onPlay={
                  selected.kind === "arcade" ? handlePlayArcade : undefined
                }
              />
            </ScrollArea>
          </main>
        </>
      ) : null}

      <AnimatePresence>
        {arcadeOpen && selected.kind === "arcade" ? (
          <GameArcade
            key="arcade"
            fullscreenTargetRef={rootRef}
            onExit={() => setArcadeOpen(false)}
          />
        ) : null}
      </AnimatePresence>
    </div>
  )
}
