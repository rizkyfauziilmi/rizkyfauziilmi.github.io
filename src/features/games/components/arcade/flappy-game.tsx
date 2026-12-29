import * as React from "react"
import { Pause, Play, RotateCcw } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { isEditableTarget } from "@/lib/common/dom"
import {
  createFlappyState,
  FLAPPY_BIRD_RADIUS,
  FLAPPY_BIRD_X,
  FLAPPY_HEIGHT,
  FLAPPY_PIPE_GAP,
  FLAPPY_PIPE_WIDTH,
  FLAPPY_WIDTH,
  flapFlappy,
  startFlappy,
  stepFlappy,
  togglePauseFlappy,
  type FlappyState,
} from "@/lib/games/flappy"

type FlappySession = {
  game: FlappyState
  bestScore: number
}

function getStatusCopy(game: FlappyState) {
  switch (game.status) {
    case "ready":
      return "Press Start, then flap with Space, Arrow Up, W, click, or tap."
    case "running":
      return "Flying — keep clear of the pipes."
    case "paused":
      return "Paused — press P or Resume to continue."
    case "over":
      return `Run over — score ${game.score}.`
  }
}

/** Theme-aware DOM Sky Hopper game with one-button flap controls. */
export function FlappyGame() {
  const rootRef = React.useRef<HTMLDivElement>(null)
  const [session, setSession] = React.useState<FlappySession>(() => ({
    game: createFlappyState(),
    bestScore: 0,
  }))
  const { game, bestScore } = session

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
      setSession((current) => {
        const nextGame = stepFlappy(current.game, deltaSeconds)
        return {
          game: nextGame,
          bestScore: Math.max(current.bestScore, nextGame.score),
        }
      })
      frameId = requestAnimationFrame(tick)
    }
    frameId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frameId)
  }, [game.status])

  const handlePrimary = () => {
    setSession((current) => {
      if (current.game.status === "over") {
        return { ...current, game: startFlappy(createFlappyState()) }
      }
      if (
        current.game.status === "running" ||
        current.game.status === "paused"
      ) {
        return { ...current, game: togglePauseFlappy(current.game) }
      }
      return { ...current, game: startFlappy(current.game) }
    })
  }

  const handleFlap = () => {
    setSession((current) => {
      if (current.game.status === "ready") {
        return { ...current, game: startFlappy(current.game) }
      }
      if (current.game.status === "running") {
        return { ...current, game: flapFlappy(current.game) }
      }
      return current
    })
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return
    if (isEditableTarget(event.target)) return
    if (event.target instanceof HTMLElement && event.target.closest("button")) {
      return
    }
    const key = event.key.toLowerCase()
    if (key === " " || key === "arrowup" || key === "w") {
      event.preventDefault()
      handleFlap()
      return
    }
    if (key === "p") {
      event.preventDefault()
      setSession((current) => ({
        ...current,
        game: togglePauseFlappy(current.game),
      }))
    }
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
      data-arcade-game-root="flappy"
      data-arcade-game-focus="flappy"
      aria-label="Sky Hopper mini game"
      onKeyDown={handleKeyDown}
      className="h-full min-h-0 w-full max-w-3xl gap-0 rounded-2xl p-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
            Arcade · Reflex
          </p>
          <h2 className="font-heading text-lg font-semibold tracking-tight">
            Sky Hopper
          </h2>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px]">
          <Badge variant="secondary" className="tabular-nums">
            Score {game.score}
          </Badge>
          <Badge variant="secondary" className="tabular-nums">
            Best {bestScore}
          </Badge>
        </div>
      </div>

      <div
        className="mt-4 flex min-h-0 flex-1 items-center justify-center"
        style={{ containerType: "size" }}
      >
        <div
          role="img"
          aria-label={`Sky Hopper board. Score ${game.score}. ${statusCopy}`}
          onPointerDown={() => {
            rootRef.current?.focus()
            handleFlap()
          }}
          style={{
            width: "min(100cqw, calc(100cqh * 0.75))",
            aspectRatio: "3 / 4",
          }}
          className="relative touch-none overflow-hidden rounded-2xl border border-border bg-linear-to-b from-sky/20 via-card to-mint/15"
        >
          {game.pipes.map((pipe) => (
            <React.Fragment key={pipe.id}>
              <div
                aria-hidden="true"
                className="absolute border-b-4 border-mint bg-mint/70"
                style={{
                  left: `${(pipe.x / FLAPPY_WIDTH) * 100}%`,
                  top: 0,
                  width: `${(FLAPPY_PIPE_WIDTH / FLAPPY_WIDTH) * 100}%`,
                  height: `${(pipe.gapTop / FLAPPY_HEIGHT) * 100}%`,
                }}
              />
              <div
                aria-hidden="true"
                className="absolute border-t-4 border-mint bg-mint/70"
                style={{
                  left: `${(pipe.x / FLAPPY_WIDTH) * 100}%`,
                  top: `${((pipe.gapTop + FLAPPY_PIPE_GAP) / FLAPPY_HEIGHT) * 100}%`,
                  bottom: 0,
                  width: `${(FLAPPY_PIPE_WIDTH / FLAPPY_WIDTH) * 100}%`,
                }}
              />
            </React.Fragment>
          ))}
          <div
            aria-hidden="true"
            className="absolute rounded-full border-2 border-background bg-primary shadow-md"
            style={{
              left: `${(FLAPPY_BIRD_X / FLAPPY_WIDTH) * 100}%`,
              top: `${(game.birdY / FLAPPY_HEIGHT) * 100}%`,
              width: `${((FLAPPY_BIRD_RADIUS * 2) / FLAPPY_WIDTH) * 100}%`,
              aspectRatio: "1",
              transform: "translate(-50%, -50%)",
            }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-[3%] bg-mint/70"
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
            setSession((current) => ({
              ...current,
              game: createFlappyState(),
            }))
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
