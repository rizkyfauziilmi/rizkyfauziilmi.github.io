import * as React from "react"
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Gamepad2,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  applySnakeDirection,
  createSnakeGame,
  getSnakeTickMs,
  stepSnake,
  type Direction,
  type SnakeState,
} from "@/features/browser/lib/snake"
import { isEditableTarget } from "@/lib/system/theme"
import { cn } from "@/lib/utils"

const KEY_DIRECTIONS: Record<string, Direction> = {
  arrowup: "up",
  w: "up",
  arrowdown: "down",
  s: "down",
  arrowleft: "left",
  a: "left",
  arrowright: "right",
  d: "right",
}

type SnakeSession = {
  game: SnakeState
  bestScore: number
}

function getStatusCopy(game: SnakeState): string {
  switch (game.status) {
    case "ready":
      return "Press Start, or move with arrow keys or WASD to begin."
    case "running":
      return "Running — use arrow keys or WASD."
    case "paused":
      return "Paused — press P to resume."
    case "over":
      return `Game over — your snake hit itself at score ${game.score}.`
    case "won":
      return "Board filled — you win!"
  }
}

/**
 * Offline Snake easter egg. Runs the tick interval only while playing and
 * handles arrow/WASD/P controls unless focus is inside an editable field.
 */
export function SnakeGame() {
  const rootRef = React.useRef<HTMLDivElement>(null)
  const [session, setSession] = React.useState<SnakeSession>(() => ({
    game: createSnakeGame(),
    bestScore: 0,
  }))
  const { game, bestScore } = session

  React.useEffect(() => {
    if (game.status !== "running") return
    const timer = window.setInterval(() => {
      setSession((current) => {
        if (current.game.status !== "running") return current
        const nextGame = stepSnake(current.game)
        return {
          game: nextGame,
          bestScore: Math.max(current.bestScore, nextGame.score),
        }
      })
    }, getSnakeTickMs(game.score))
    return () => window.clearInterval(timer)
  }, [game.status, game.score])

  const turn = (direction: Direction) => {
    setSession((current) => {
      const currentGame = current.game
      if (currentGame.status === "paused") return current
      const nextGame =
        currentGame.status === "ready"
          ? { ...currentGame, status: "running" as const }
          : currentGame.status === "running"
            ? currentGame
            : { ...createSnakeGame(), status: "running" as const }
      return {
        ...current,
        game: applySnakeDirection(nextGame, direction),
      }
    })
  }

  const startFresh = () => {
    setSession((current) => ({
      ...current,
      game: { ...createSnakeGame(), status: "running" },
    }))
  }

  const handlePrimary = () => {
    setSession((current) => {
      const currentGame = current.game
      if (currentGame.status === "running") {
        return { ...current, game: { ...currentGame, status: "paused" } }
      }
      if (currentGame.status === "paused") {
        return { ...current, game: { ...currentGame, status: "running" } }
      }
      if (currentGame.status === "over" || currentGame.status === "won") {
        return {
          ...current,
          game: { ...createSnakeGame(), status: "running" },
        }
      }
      return { ...current, game: { ...currentGame, status: "running" } }
    })
  }

  const togglePause = () => {
    setSession((current) => {
      if (current.game.status === "running") {
        return { ...current, game: { ...current.game, status: "paused" } }
      }
      if (current.game.status === "paused") {
        return { ...current, game: { ...current.game, status: "running" } }
      }
      return current
    })
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return
    // Leave search and terminal typing alone while the game happens to be mounted nearby.
    if (isEditableTarget(event.target)) return

    const direction = KEY_DIRECTIONS[event.key.toLowerCase()]
    if (direction) {
      event.preventDefault()
      turn(direction)
      return
    }

    if (event.target instanceof HTMLElement && event.target.closest("button")) {
      return
    }

    if (event.key.toLowerCase() === "p") {
      event.preventDefault()
      togglePause()
    }
  }

  const head = game.snake[0]
  const headKey = `${head.x},${head.y}`
  const bodyKeys = new Set(
    game.snake.slice(1).map((point) => `${point.x},${point.y}`)
  )
  const foodKey = game.food ? `${game.food.x},${game.food.y}` : null

  return (
    <Card
      ref={rootRef}
      tabIndex={0}
      aria-label="KSE Snake offline game"
      onKeyDown={handleKeyDown}
      className="mt-5 w-full max-w-lg gap-0 rounded-2xl p-4 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-2xl bg-sky/15 text-sky">
            <Gamepad2 className="size-5" />
          </span>
          <div>
            <p className="font-mono text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
              Offline arcade
            </p>
            <h2 className="font-heading text-lg font-semibold tracking-tight">
              KSE Snake
            </h2>
          </div>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px]">
          <Badge
            variant="secondary"
            className="h-auto rounded-full bg-tile px-2.5 py-1 text-[11px] font-normal tabular-nums"
          >
            Score {game.score}
          </Badge>
          <Badge
            variant="secondary"
            className="h-auto rounded-full bg-tile px-2.5 py-1 text-[11px] font-normal text-muted-foreground tabular-nums"
          >
            Best {bestScore}
          </Badge>
        </div>
      </div>

      <div
        role="img"
        aria-label={`Snake board. Score ${game.score}. ${getStatusCopy(game)}`}
        onClick={() => rootRef.current?.focus()}
        className="mx-auto mt-4 grid aspect-square w-full max-w-[360px] gap-px rounded-2xl border border-border bg-inset p-1.5"
        style={{
          gridTemplateColumns: `repeat(${game.size}, minmax(0, 1fr))`,
        }}
      >
        {Array.from({ length: game.size * game.size }, (_, index) => {
          const x = index % game.size
          const y = Math.floor(index / game.size)
          const key = `${x},${y}`
          const isHead = key === headKey
          const isBody = bodyKeys.has(key)
          const isFood = key === foodKey
          return (
            <span
              key={key}
              aria-hidden="true"
              className={cn(
                "aspect-square rounded-[2px]",
                isHead
                  ? "bg-mint"
                  : isBody
                    ? "bg-primary/85"
                    : isFood
                      ? "scale-75 rounded-full bg-rose"
                      : "bg-tile/60"
              )}
            />
          )
        })}
      </div>

      <p
        role="status"
        aria-live="polite"
        className="mt-3 text-center text-xs text-muted-foreground"
      >
        {getStatusCopy(game)}
      </p>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <Button type="button" size="sm" onClick={handlePrimary}>
          {game.status === "running" ? <Pause /> : <Play />}
          {game.status === "running"
            ? "Pause"
            : game.status === "paused"
              ? "Resume"
              : game.status === "ready"
                ? "Start"
                : "Play again"}
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={startFresh}>
          <RotateCcw />
          Restart
        </Button>
      </div>

      <div className="mx-auto mt-3 grid w-fit grid-cols-3 gap-1">
        <span aria-hidden="true" />
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          shape="circle"
          aria-label="Move up"
          disabled={game.status !== "running"}
          onClick={() => turn("up")}
        >
          <ArrowUp />
        </Button>
        <span aria-hidden="true" />
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          shape="circle"
          aria-label="Move left"
          disabled={game.status !== "running"}
          onClick={() => turn("left")}
        >
          <ArrowLeft />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          shape="circle"
          aria-label="Move down"
          disabled={game.status !== "running"}
          onClick={() => turn("down")}
        >
          <ArrowDown />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          shape="circle"
          aria-label="Move right"
          disabled={game.status !== "running"}
          onClick={() => turn("right")}
        >
          <ArrowRight />
        </Button>
      </div>
    </Card>
  )
}
