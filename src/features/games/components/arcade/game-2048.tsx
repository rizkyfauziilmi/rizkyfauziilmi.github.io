import * as React from "react"
import { RotateCcw } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { isEditableTarget } from "@/lib/common/dom"
import {
  createGame2048,
  moveGame2048,
  type Direction2048,
  type Game2048State,
} from "@/lib/games/merge-2048"
import { cn } from "@/lib/utils"

const KEY_DIRECTIONS: Record<string, Direction2048> = {
  arrowleft: "left",
  a: "left",
  arrowright: "right",
  d: "right",
  arrowup: "up",
  w: "up",
  arrowdown: "down",
  s: "down",
}

const TILE_TONES = [
  "bg-card text-foreground",
  "bg-sky/20 text-foreground",
  "bg-mint/30 text-foreground",
  "bg-violet/30 text-foreground",
  "bg-sky/55 text-foreground",
  "bg-primary text-primary-foreground",
] as const

function getTileTone(value: number) {
  if (value === 0) return "bg-muted/50"
  const level = Math.max(
    0,
    Math.min(TILE_TONES.length - 1, Math.log2(value) - 1)
  )
  return TILE_TONES[level]
}

/** Returns the status line for a Merge 2048 board. */
export function get2048StatusCopy(game: Game2048State) {
  if (game.status === "over") return "No moves left — start a new game."
  if (game.won) return "2048 reached — keep going!"
  return "Use arrow keys, WASD, or swipe on the board."
}

/** Theme-aware DOM Merge 2048 game with keyboard and swipe controls. */
export function Game2048() {
  const rootRef = React.useRef<HTMLDivElement>(null)
  const swipeRef = React.useRef<{ x: number; y: number } | null>(null)
  const [game, setGame] = React.useState(createGame2048)

  React.useEffect(() => {
    rootRef.current?.focus({ preventScroll: true })
  }, [])

  const move = (direction: Direction2048) => {
    setGame((current) => moveGame2048(current, direction))
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return
    if (isEditableTarget(event.target)) return
    const direction = KEY_DIRECTIONS[event.key.toLowerCase()]
    if (!direction) return
    event.preventDefault()
    move(direction)
  }

  return (
    <Card
      ref={rootRef}
      tabIndex={0}
      data-arcade-game-root="2048"
      data-arcade-game-focus="2048"
      aria-label="Merge 2048 mini game"
      onKeyDown={handleKeyDown}
      className="h-full min-h-0 w-full max-w-3xl gap-0 rounded-2xl p-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
            Arcade · Puzzle
          </p>
          <h2 className="font-heading text-lg font-semibold tracking-tight">
            Merge 2048
          </h2>
        </div>
        <Badge
          variant="secondary"
          className="font-mono text-[11px] tabular-nums"
        >
          Score {game.score}
        </Badge>
      </div>

      <div
        className="mt-4 flex min-h-0 flex-1 items-center justify-center"
        style={{ containerType: "size" }}
      >
        <div
          role="img"
          aria-label={`Merge 2048 board. Score ${game.score}. ${get2048StatusCopy(game)}`}
          onPointerDown={(event) => {
            swipeRef.current = { x: event.clientX, y: event.clientY }
            rootRef.current?.focus()
          }}
          onPointerUp={(event) => {
            const start = swipeRef.current
            swipeRef.current = null
            if (!start) return
            const dx = event.clientX - start.x
            const dy = event.clientY - start.y
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return
            if (Math.abs(dx) > Math.abs(dy)) {
              move(dx > 0 ? "right" : "left")
            } else {
              move(dy > 0 ? "down" : "up")
            }
          }}
          onPointerCancel={() => {
            swipeRef.current = null
          }}
          style={{
            width: "min(100cqw, 100cqh)",
            aspectRatio: "1 / 1",
          }}
          className="grid touch-none grid-cols-4 grid-rows-4 gap-2 rounded-2xl border border-border bg-inset p-2 select-none"
        >
          {game.cells.map((value, index) => (
            <div
              key={index}
              aria-hidden="true"
              className={cn(
                "flex min-h-0 items-center justify-center rounded-xl text-lg font-semibold tabular-nums transition-colors sm:text-2xl",
                getTileTone(value)
              )}
            >
              {value === 0 ? "" : value}
            </div>
          ))}
        </div>
      </div>

      <p
        role="status"
        aria-live="polite"
        className="mt-3 text-center text-xs text-muted-foreground"
      >
        {get2048StatusCopy(game)}
      </p>

      <div className="mt-4 flex justify-center">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            setGame(createGame2048())
            rootRef.current?.focus({ preventScroll: true })
          }}
        >
          <RotateCcw />
          New game
        </Button>
      </div>
    </Card>
  )
}
