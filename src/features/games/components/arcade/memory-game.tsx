import * as React from "react"
import {
  Cherry,
  Crown,
  Fish,
  Ghost,
  Heart,
  Rocket,
  RotateCcw,
  Star,
  Zap,
  type LucideIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { findGridFocusTarget } from "@/features/games/components/arcade/arcade-grid-focus"
import {
  createMemoryMatch,
  flipMemoryCard,
  MEMORY_MATCH_PAIRS,
  resolveMemoryMismatch,
} from "@/lib/games/memory-match"
import { cn } from "@/lib/utils"

const MISMATCH_DELAY_MS = 900

const SYMBOLS: { name: string; icon: LucideIcon; tone: string }[] = [
  { name: "heart", icon: Heart, tone: "text-rose" },
  { name: "star", icon: Star, tone: "text-sky" },
  { name: "ghost", icon: Ghost, tone: "text-violet" },
  { name: "crown", icon: Crown, tone: "text-mint" },
  { name: "bolt", icon: Zap, tone: "text-rose" },
  { name: "cherry", icon: Cherry, tone: "text-sky" },
  { name: "fish", icon: Fish, tone: "text-mint" },
  { name: "rocket", icon: Rocket, tone: "text-violet" },
]

/** Theme-aware DOM Memory Match game with eight local symbol pairs. */
export function MemoryGame() {
  const rootRef = React.useRef<HTMLDivElement>(null)
  const cardRefs = React.useRef<Array<HTMLButtonElement | null>>([])
  const [game, setGame] = React.useState(createMemoryMatch)
  const [round, setRound] = React.useState(0)

  React.useEffect(() => {
    const firstCard = cardRefs.current.find((card) => card && !card.disabled)
    firstCard?.focus({ preventScroll: true })
  }, [round])

  React.useEffect(() => {
    const active = document.activeElement
    const activeIndex = cardRefs.current.findIndex((card) => card === active)
    if (activeIndex === -1 || !cardRefs.current[activeIndex]?.disabled) return
    for (let step = 1; step <= game.cards.length; step += 1) {
      const nextIndex = (activeIndex + step) % game.cards.length
      const nextCard = cardRefs.current[nextIndex]
      if (nextCard && !nextCard.disabled) {
        nextCard.focus({ preventScroll: true })
        return
      }
    }
    rootRef.current?.focus({ preventScroll: true })
  }, [game.cards])

  const handleCardKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return
    const nextIndex = findGridFocusTarget(index, 4, event.key, (candidate) => {
      const card = cardRefs.current[candidate]
      return !card || card.disabled
    })
    if (nextIndex === null) return
    event.preventDefault()
    cardRefs.current[nextIndex]?.focus({ preventScroll: true })
  }

  React.useEffect(() => {
    if (game.selected.length !== 2) return
    const timer = window.setTimeout(() => {
      setGame(resolveMemoryMismatch)
    }, MISMATCH_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [game.selected])

  const matchedPairs = game.cards.filter((card) => card.matched).length / 2
  const statusCopy =
    game.status === "won"
      ? "All pairs matched — you win!"
      : `Find all ${MEMORY_MATCH_PAIRS} pairs. Use arrow keys and Enter or Space to flip.`

  return (
    <Card
      ref={rootRef}
      tabIndex={0}
      data-arcade-game-root="memory"
      aria-label="Memory Match mini game"
      className="h-full min-h-0 w-full max-w-3xl gap-0 rounded-2xl p-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
            Arcade · Memory
          </p>
          <h2 className="font-heading text-lg font-semibold tracking-tight">
            Memory Match
          </h2>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px]">
          <Badge variant="secondary" className="tabular-nums">
            Moves {game.moves}
          </Badge>
          <Badge variant="secondary" className="tabular-nums">
            Pairs {matchedPairs}/{MEMORY_MATCH_PAIRS}
          </Badge>
        </div>
      </div>

      <div
        className="mt-4 flex min-h-0 flex-1 items-center justify-center"
        style={{ containerType: "size" }}
      >
        <div
          style={{
            width: "min(100cqw, 100cqh)",
            aspectRatio: "1 / 1",
          }}
          className="grid grid-cols-4 grid-rows-4 gap-2"
        >
          {game.cards.map((card, index) => {
            const symbol = SYMBOLS[card.value % SYMBOLS.length]
            const visible = card.flipped || card.matched
            const stateLabel = card.matched
              ? `matched ${symbol.name}`
              : card.flipped
                ? `showing ${symbol.name}`
                : "face down"
            return (
              <Button
                key={card.id}
                ref={(element) => {
                  cardRefs.current[index] = element
                }}
                type="button"
                variant="outline"
                data-arcade-game-focus="memory"
                aria-label={`Card ${index + 1}, ${stateLabel}`}
                disabled={card.matched || game.status === "won"}
                onClick={() =>
                  setGame((current) => flipMemoryCard(current, index))
                }
                onKeyDown={(event) => handleCardKeyDown(event, index)}
                className={cn(
                  "size-full min-h-0 min-w-0 rounded-xl p-0",
                  card.matched && "border-mint/50 bg-mint/15",
                  card.flipped &&
                    !card.matched &&
                    "border-primary/50 bg-primary/10"
                )}
              >
                {visible ? (
                  <symbol.icon
                    aria-hidden="true"
                    className={cn("size-6 sm:size-8", symbol.tone)}
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="font-heading text-lg text-muted-foreground/50"
                  >
                    ?
                  </span>
                )}
              </Button>
            )
          })}
        </div>
      </div>

      <p
        role="status"
        aria-live="polite"
        className="mt-3 text-center text-xs text-muted-foreground"
      >
        {statusCopy}
      </p>

      <div className="mt-4 flex justify-center">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            setGame(createMemoryMatch())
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
