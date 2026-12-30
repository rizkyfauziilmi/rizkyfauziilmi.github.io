import type { ComponentType } from "react"
import { Brain, BrickWall, Grid3X3, Hash, type LucideIcon } from "lucide-react"

import { BreakoutGame } from "@/features/games/components/arcade/breakout-game"
import { Game2048 } from "@/features/games/components/arcade/game-2048"
import { MemoryGame } from "@/features/games/components/arcade/memory-game"
import { MinesweeperGame } from "@/features/games/components/arcade/minesweeper-game"

export type ArcadeGameId = "breakout" | "2048" | "minesweeper" | "memory"

export type ArcadeGameOption = {
  id: ArcadeGameId
  title: string
  category: string
  tagline: string
  icon: LucideIcon
}

/** Selectable Pocket Arcade mini games in menu order. */
export const ARCADE_OPTIONS: readonly ArcadeGameOption[] = [
  {
    id: "breakout",
    title: "Brick Basher",
    category: "Arcade",
    tagline: "Smash every brick with the paddle.",
    icon: BrickWall,
  },
  {
    id: "2048",
    title: "Merge 2048",
    category: "Puzzle",
    tagline: "Slide tiles and build the 2048 tile.",
    icon: Hash,
  },
  {
    id: "minesweeper",
    title: "Minefield",
    category: "Puzzle",
    tagline: "Flag mines and clear the board safely.",
    icon: Grid3X3,
  },
  {
    id: "memory",
    title: "Memory Match",
    category: "Memory",
    tagline: "Flip cards and match all eight pairs.",
    icon: Brain,
  },
]

/** Renderers keyed by mini game id. */
export const ARCADE_COMPONENTS: Record<ArcadeGameId, ComponentType> = {
  breakout: BreakoutGame,
  "2048": Game2048,
  minesweeper: MinesweeperGame,
  memory: MemoryGame,
}
