import * as React from "react"
import { Bomb, Flag, RotateCcw } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Toggle } from "@/components/ui/toggle"
import { findGridFocusTarget } from "@/features/games/components/arcade/arcade-grid-focus"
import {
  createMinesweeper,
  revealMinesweeper,
  toggleFlagMinesweeper,
  type MinesweeperCell,
  type MinesweeperState,
} from "@/lib/games/minesweeper"
import { cn } from "@/lib/utils"

const NUMBER_TONES: Record<number, string> = {
  1: "text-sky",
  2: "text-mint",
  3: "text-rose",
  4: "text-violet",
}

function getStatusCopy(game: MinesweeperState) {
  switch (game.status) {
    case "ready":
      return "Click any cell to start; press Enter on a cell and F toggles flag mode. The first opening is always safe."
    case "playing":
      return "Clear every safe cell without hitting a mine. Arrow keys move; F toggles flag mode."
    case "won":
      return "Field cleared — you win!"
    case "lost":
      return "Boom! You hit a mine."
  }
}

function getCellLabel(cell: MinesweeperCell, index: number, size: number) {
  const row = Math.floor(index / size) + 1
  const column = (index % size) + 1
  const position = `Row ${row}, column ${column}`
  if (cell.revealed) {
    if (cell.mine) return `${position}, mine`
    return cell.adjacent > 0
      ? `${position}, ${cell.adjacent} adjacent mines`
      : `${position}, empty`
  }
  return cell.flagged ? `${position}, flagged` : `${position}, hidden`
}

/** Theme-aware DOM Minefield game with flag mode and right-click flags. */
export function MinesweeperGame() {
  const rootRef = React.useRef<HTMLDivElement>(null)
  const cellRefs = React.useRef<Array<HTMLButtonElement | null>>([])
  const [game, setGame] = React.useState(createMinesweeper)
  const [flagMode, setFlagMode] = React.useState(false)
  const [round, setRound] = React.useState(0)

  React.useEffect(() => {
    const firstCell = cellRefs.current.find((cell) => cell && !cell.disabled)
    firstCell?.focus({ preventScroll: true })
  }, [round])

  React.useEffect(() => {
    const active = document.activeElement
    const activeIndex = cellRefs.current.findIndex((cell) => cell === active)
    if (activeIndex === -1 || !cellRefs.current[activeIndex]?.disabled) return
    for (let step = 1; step <= game.cells.length; step += 1) {
      const nextIndex = (activeIndex + step) % game.cells.length
      const nextCell = cellRefs.current[nextIndex]
      if (nextCell && !nextCell.disabled) {
        nextCell.focus({ preventScroll: true })
        return
      }
    }
    rootRef.current?.focus({ preventScroll: true })
  }, [game])

  const handleReveal = (index: number) => {
    setGame((current) =>
      flagMode
        ? toggleFlagMinesweeper(current, index)
        : revealMinesweeper(current, index)
    )
  }

  const handleCellKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return
    if (event.key.toLowerCase() === "f") {
      event.preventDefault()
      setFlagMode((current) => !current)
      return
    }
    const nextIndex = findGridFocusTarget(
      index,
      game.size,
      event.key,
      (candidate) => {
        const cell = cellRefs.current[candidate]
        return !cell || cell.disabled
      }
    )
    if (nextIndex === null) return
    event.preventDefault()
    cellRefs.current[nextIndex]?.focus({ preventScroll: true })
  }

  const flaggedCount = game.cells.filter((cell) => cell.flagged).length
  const statusCopy = getStatusCopy(game)
  const ended = game.status === "won" || game.status === "lost"

  return (
    <Card
      ref={rootRef}
      tabIndex={0}
      data-arcade-game-root="minesweeper"
      aria-label="Minefield mini game"
      className="h-full min-h-0 w-full max-w-3xl gap-0 rounded-2xl p-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
            Arcade · Puzzle
          </p>
          <h2 className="font-heading text-lg font-semibold tracking-tight">
            Minefield
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="tabular-nums">
            Mines {Math.max(0, game.mineCount - flaggedCount)}
          </Badge>
          <Toggle
            variant="outline"
            size="sm"
            pressed={flagMode}
            onPressedChange={setFlagMode}
            aria-label="Flag mode"
            className="aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
          >
            <Flag aria-hidden="true" />
            Flag
          </Toggle>
        </div>
      </div>

      <div
        className="mt-4 flex min-h-0 flex-1 items-center justify-center"
        style={{ containerType: "size" }}
      >
        <div
          role="img"
          aria-label={`Minefield board. ${statusCopy}`}
          style={{
            width: "min(100cqw, 100cqh)",
            aspectRatio: "1 / 1",
          }}
          className="grid grid-cols-9 grid-rows-[repeat(9,minmax(0,1fr))] gap-1 rounded-2xl border border-border bg-inset p-2"
        >
          {game.cells.map((cell, index) => (
            <Button
              key={index}
              ref={(element) => {
                cellRefs.current[index] = element
              }}
              type="button"
              variant={cell.revealed ? "secondary" : "outline"}
              size="icon-sm"
              data-arcade-game-focus="minesweeper"
              aria-label={getCellLabel(cell, index, game.size)}
              disabled={cell.revealed || ended}
              onClick={() => handleReveal(index)}
              onKeyDown={(event) => handleCellKeyDown(event, index)}
              onContextMenu={(event) => {
                event.preventDefault()
                setGame((current) => toggleFlagMinesweeper(current, index))
              }}
              className={cn(
                "size-full min-w-0 rounded-md p-0 font-mono text-xs tabular-nums",
                cell.revealed && "bg-muted/70",
                cell.revealed &&
                  cell.mine &&
                  "bg-rose/20 text-rose hover:bg-rose/20",
                cell.revealed &&
                  cell.adjacent > 0 &&
                  NUMBER_TONES[cell.adjacent]
              )}
            >
              {cell.revealed ? (
                cell.mine ? (
                  <Bomb aria-hidden="true" className="size-3.5" />
                ) : cell.adjacent > 0 ? (
                  cell.adjacent
                ) : null
              ) : cell.flagged ? (
                <Flag aria-hidden="true" className="size-3.5 text-rose" />
              ) : null}
            </Button>
          ))}
        </div>
      </div>

      <p
        role="status"
        aria-live="polite"
        className="mt-3 text-center text-xs text-muted-foreground"
      >
        {statusCopy}
      </p>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            setGame(createMinesweeper())
            setFlagMode(false)
            setRound((current) => current + 1)
          }}
        >
          <RotateCcw />
          New game
        </Button>
      </div>
    </Card>
  )
}
