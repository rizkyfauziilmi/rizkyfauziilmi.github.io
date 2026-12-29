import * as React from "react"
import { Pause, Play, RotateCcw } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  BREAKOUT_BALL_RADIUS,
  BREAKOUT_HEIGHT,
  BREAKOUT_PADDLE_HEIGHT,
  BREAKOUT_PADDLE_WIDTH,
  BREAKOUT_PADDLE_Y,
  BREAKOUT_WIDTH,
  createBreakoutState,
  moveBreakoutPaddle,
  pauseBreakout,
  startBreakout,
  stepBreakout,
  type BreakoutState,
} from "@/lib/games/breakout"
import { isEditableTarget } from "@/lib/common/dom"
import { cn } from "@/lib/utils"

const BRICK_TONES = [
  "bg-rose",
  "bg-sky",
  "bg-mint",
  "bg-violet",
  "bg-rose/75",
] as const

function getStatusCopy(game: BreakoutState) {
  switch (game.status) {
    case "ready":
      return "Press Start, then move the paddle with \u2190 \u2192, A/D, or the pointer."
    case "running":
      return "Running — keep the ball in play."
    case "paused":
      return "Paused — press P or Resume to continue."
    case "over":
      return "Game over — the ball got past you."
    case "won":
      return "Board cleared — you win!"
  }
}

/** Theme-aware DOM Brick Basher game driven by requestAnimationFrame. */
export function BreakoutGame() {
  const rootRef = React.useRef<HTMLDivElement>(null)
  const [game, setGame] = React.useState(createBreakoutState)

  React.useEffect(() => {
    rootRef.current?.focus({ preventScroll: true })
  }, [])

  React.useEffect(() => {
    if (game.status !== "running") return
    let frameId = 0
    let last = performance.now()
    const tick = (now: number) => {
      const deltaSeconds = (now - last) / 1000
      last = now
      setGame((current) => stepBreakout(current, deltaSeconds))
      frameId = requestAnimationFrame(tick)
    }
    frameId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frameId)
  }, [game.status])

  const handlePrimary = () => {
    setGame((current) => {
      if (current.status === "running") return pauseBreakout(current)
      if (current.status === "over" || current.status === "won") {
        return startBreakout(createBreakoutState())
      }
      return startBreakout(current)
    })
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return
    if (isEditableTarget(event.target)) return
    const key = event.key.toLowerCase()
    if (key === "arrowleft" || key === "a") {
      event.preventDefault()
      setGame((current) => moveBreakoutPaddle(current, current.paddleX - 32))
      return
    }
    if (key === "arrowright" || key === "d") {
      event.preventDefault()
      setGame((current) => moveBreakoutPaddle(current, current.paddleX + 32))
      return
    }
    if (event.target instanceof HTMLElement && event.target.closest("button")) {
      return
    }
    if (key === "p" || key === " ") {
      event.preventDefault()
      handlePrimary()
    }
  }

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    if (rect.width === 0) return
    const x = ((event.clientX - rect.left) / rect.width) * BREAKOUT_WIDTH
    setGame((current) => moveBreakoutPaddle(current, x))
  }

  const statusCopy = getStatusCopy(game)
  const primaryLabel =
    game.status === "running"
      ? "Pause"
      : game.status === "paused"
        ? "Resume"
        : game.status === "ready"
          ? "Start"
          : "Play again"

  return (
    <Card
      ref={rootRef}
      tabIndex={0}
      data-arcade-game-root="breakout"
      data-arcade-game-focus="breakout"
      aria-label="Brick Basher mini game"
      onKeyDown={handleKeyDown}
      className="h-full min-h-0 w-full max-w-5xl gap-0 rounded-2xl p-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
            Arcade · Breakout
          </p>
          <h2 className="font-heading text-lg font-semibold tracking-tight">
            Brick Basher
          </h2>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px]">
          <Badge variant="secondary" className="tabular-nums">
            Score {game.score}
          </Badge>
          <Badge variant="secondary" className="tabular-nums">
            Lives {Math.max(0, game.lives)}
          </Badge>
        </div>
      </div>

      <div
        className="mt-4 flex min-h-0 flex-1 items-center justify-center"
        style={{ containerType: "size" }}
      >
        <div
          role="img"
          aria-label={`Brick Basher board. Score ${game.score}. Lives ${Math.max(0, game.lives)}. ${statusCopy}`}
          onPointerMove={handlePointerMove}
          onPointerDown={(event) => {
            rootRef.current?.focus()
            event.currentTarget.setPointerCapture?.(event.pointerId)
            handlePointerMove(event)
          }}
          style={{
            width: "min(100cqw, calc(100cqh * 1.5))",
            aspectRatio: "3 / 2",
          }}
          className="relative touch-none overflow-hidden rounded-2xl border border-border bg-inset"
        >
          {game.bricks
            .filter((brick) => brick.alive)
            .map((brick) => (
              <div
                key={brick.id}
                aria-hidden="true"
                className={cn(
                  "absolute rounded-[2px] opacity-90",
                  BRICK_TONES[brick.row % BRICK_TONES.length]
                )}
                style={{
                  left: `${(brick.x / BREAKOUT_WIDTH) * 100}%`,
                  top: `${(brick.y / BREAKOUT_HEIGHT) * 100}%`,
                  width: `${(brick.width / BREAKOUT_WIDTH) * 100}%`,
                  height: `${(brick.height / BREAKOUT_HEIGHT) * 100}%`,
                }}
              />
            ))}
          <div
            aria-hidden="true"
            className="absolute rounded-full bg-foreground shadow-sm"
            style={{
              left: `${(game.ball.x / BREAKOUT_WIDTH) * 100}%`,
              top: `${(game.ball.y / BREAKOUT_HEIGHT) * 100}%`,
              width: `${((BREAKOUT_BALL_RADIUS * 2) / BREAKOUT_WIDTH) * 100}%`,
              aspectRatio: "1",
              transform: "translate(-50%, -50%)",
            }}
          />
          <div
            aria-hidden="true"
            className="absolute rounded-full bg-primary"
            style={{
              left: `${(game.paddleX / BREAKOUT_WIDTH) * 100}%`,
              top: `${(BREAKOUT_PADDLE_Y / BREAKOUT_HEIGHT) * 100}%`,
              width: `${(BREAKOUT_PADDLE_WIDTH / BREAKOUT_WIDTH) * 100}%`,
              height: `${(BREAKOUT_PADDLE_HEIGHT / BREAKOUT_HEIGHT) * 100}%`,
              transform: "translateX(-50%)",
            }}
          />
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
          size="sm"
          onClick={() => {
            handlePrimary()
            rootRef.current?.focus({ preventScroll: true })
          }}
        >
          {game.status === "running" ? <Pause /> : <Play />}
          {primaryLabel}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            setGame(createBreakoutState())
            rootRef.current?.focus({ preventScroll: true })
          }}
        >
          <RotateCcw />
          Restart
        </Button>
      </div>
    </Card>
  )
}
