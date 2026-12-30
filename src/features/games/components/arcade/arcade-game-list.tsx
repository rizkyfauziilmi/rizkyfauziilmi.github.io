import { motion } from "motion/react"
import { Play } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { ArcadeGamePreview } from "@/features/games/components/arcade/arcade-game-preview"
import {
  ARCADE_OPTIONS,
  type ArcadeGameId,
} from "@/features/games/components/arcade/arcade-games"

type ArcadeGameListProps = {
  reduceMotion: boolean | null
  onPlay: (game: ArcadeGameId) => void
}

/** Game picker page listing every mini game with a visual preview. */
export function ArcadeGameList({ reduceMotion, onPlay }: ArcadeGameListProps) {
  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-5xl flex-col gap-4">
      <div className="flex shrink-0 flex-col gap-1">
        <p className="font-mono text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
          Start game
        </p>
        <h2 className="font-heading text-xl font-semibold tracking-tight">
          Choose a game
        </h2>
        <p className="text-sm text-muted-foreground">
          Pick a mini game to preview its board and play.
        </p>
      </div>

      <ScrollArea className="min-h-0 flex-1 [&_[data-slot=scroll-area-scrollbar]]:w-1.5 [&_[data-slot=scroll-area-thumb]]:bg-muted-foreground/30">
        <div className="grid gap-4 pb-2 sm:grid-cols-2 xl:grid-cols-3">
          {ARCADE_OPTIONS.map((option, index) => {
            const Icon = option.icon
            return (
              <motion.div
                key={option.id}
                initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : {
                        duration: 0.18,
                        delay: Math.min(index * 0.04, 0.2),
                        ease: "easeOut",
                      }
                }
                whileHover={reduceMotion ? undefined : { y: -3 }}
                className="h-full"
              >
                <Card className="h-full gap-0 overflow-hidden p-0 pt-0">
                  <ArcadeGamePreview game={option.id} />
                  <div className="flex flex-1 flex-col gap-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/50">
                          <Icon aria-hidden="true" className="size-4" />
                        </span>
                        <h3 className="truncate font-heading text-base font-semibold tracking-tight">
                          {option.title}
                        </h3>
                      </div>
                      <Badge variant="secondary" className="shrink-0">
                        {option.category}
                      </Badge>
                    </div>
                    <p className="flex-1 text-xs text-muted-foreground">
                      {option.tagline}
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      aria-label={`Play ${option.title}`}
                      onClick={() => onPlay(option.id)}
                      className="w-full"
                    >
                      <Play aria-hidden="true" />
                      Play
                    </Button>
                  </div>
                </Card>
              </motion.div>
            )
          })}
        </div>
      </ScrollArea>
    </div>
  )
}
