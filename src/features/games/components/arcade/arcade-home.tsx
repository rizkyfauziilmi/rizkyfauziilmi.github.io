import { motion } from "motion/react"
import {
  Gamepad2,
  LogOut,
  Maximize2,
  Minimize2,
  Play,
  Settings,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { ArcadeDisplayMode } from "@/store/settings"

type ArcadeHomeProps = {
  displayMode: ArcadeDisplayMode
  reduceMotion: boolean | null
  onStartGame: () => void
  onOpenSettings: () => void
  onExit: () => void
}

/** Main arcade menu with Start game, Settings, and Exit game actions. */
export function ArcadeHome({
  displayMode,
  reduceMotion,
  onStartGame,
  onOpenSettings,
  onExit,
}: ArcadeHomeProps) {
  const actions = [
    {
      label: "Start game",
      description: "Browse four mini games with previews and jump in.",
      icon: Play,
      onClick: onStartGame,
      primary: true,
    },
    {
      label: "Settings",
      description: "Choose windowed or full screen and motion options.",
      icon: Settings,
      onClick: onOpenSettings,
      primary: false,
    },
    {
      label: "Exit game",
      description: "Close Pocket Arcade and return to the library.",
      icon: LogOut,
      onClick: onExit,
      primary: false,
    },
  ] as const
  const DisplayIcon = displayMode === "fullscreen" ? Maximize2 : Minimize2

  return (
    <div className="mx-auto flex h-full w-full max-w-3xl flex-col justify-center gap-5 overflow-y-auto py-2">
      <div className="flex flex-col items-center gap-2 text-center">
        <div
          aria-hidden="true"
          className="flex size-12 items-center justify-center rounded-2xl border border-border bg-card shadow-sm"
        >
          <Gamepad2 className="size-6 text-primary" />
        </div>
        <p className="font-mono text-[10px] tracking-[0.22em] text-muted-foreground uppercase">
          Pocket Arcade
        </p>
        <h2 className="font-heading text-2xl font-semibold tracking-tight">
          Main menu
        </h2>
        <p className="max-w-md text-sm text-muted-foreground">
          Four quick local games, built for short breaks.
        </p>
        <Badge variant="outline" className="mt-1 gap-1.5">
          <DisplayIcon aria-hidden="true" className="size-3" />
          {displayMode === "fullscreen" ? "Full screen" : "Windowed"}
        </Badge>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {actions.map((action, index) => {
          const Icon = action.icon
          return (
            <motion.div
              key={action.label}
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : {
                      duration: 0.18,
                      delay: index * 0.04,
                      ease: "easeOut",
                    }
              }
              whileHover={reduceMotion ? undefined : { y: -2 }}
              whileTap={reduceMotion ? undefined : { scale: 0.98 }}
            >
              <Button
                type="button"
                variant={action.primary ? "default" : "outline"}
                aria-label={action.label}
                onClick={action.onClick}
                className="h-full w-full justify-start gap-3 p-4 text-left whitespace-normal"
              >
                <span
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-lg border",
                    action.primary
                      ? "border-primary-foreground/20 bg-primary-foreground/10"
                      : "border-border bg-muted/50"
                  )}
                >
                  <Icon aria-hidden="true" className="size-4" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
                  <span className="text-sm font-semibold">{action.label}</span>
                  <span
                    className={cn(
                      "text-xs font-normal",
                      action.primary
                        ? "text-primary-foreground/75"
                        : "text-muted-foreground"
                    )}
                  >
                    {action.description}
                  </span>
                </span>
              </Button>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
