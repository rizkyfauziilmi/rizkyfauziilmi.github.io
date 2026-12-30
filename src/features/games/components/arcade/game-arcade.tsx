import * as React from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { ArrowLeft, Gamepad2, LogOut } from "lucide-react"

import { Button } from "@/components/ui/button"
import { ArcadeGameList } from "@/features/games/components/arcade/arcade-game-list"
import {
  ARCADE_COMPONENTS,
  ARCADE_OPTIONS,
  type ArcadeGameId,
} from "@/features/games/components/arcade/arcade-games"
import { ArcadeHome } from "@/features/games/components/arcade/arcade-home"
import { ArcadeSettings } from "@/features/games/components/arcade/arcade-settings"
import { useSettingsStore, type ArcadeDisplayMode } from "@/store/settings"

type ArcadePage = "home" | "games" | "settings"

/** Full-window Pocket Arcade with main menu, game list, gameplay, and settings pages. */
export function GameArcade({
  onExit,
  fullscreenTargetRef,
}: {
  onExit: () => void
  fullscreenTargetRef?: React.RefObject<HTMLDivElement | null>
}) {
  const rootRef = React.useRef<HTMLDivElement>(null)
  const targetRef = fullscreenTargetRef ?? rootRef
  const systemReducedMotion = useReducedMotion()
  const displayMode = useSettingsStore((state) => state.arcadeDisplayMode)
  const animations = useSettingsStore((state) => state.arcadeAnimations)
  const setDisplayMode = useSettingsStore((state) => state.setArcadeDisplayMode)
  const setAnimations = useSettingsStore((state) => state.setArcadeAnimations)
  const reduceMotion = systemReducedMotion || !animations
  const [page, setPage] = React.useState<ArcadePage>("home")
  const [activeGame, setActiveGame] = React.useState<ArcadeGameId | null>(null)
  const [fullscreenSupported] = React.useState(
    () => typeof document !== "undefined" && document.fullscreenEnabled === true
  )
  const [fullscreenActive, setFullscreenActive] = React.useState(false)
  const ActiveGame = activeGame ? ARCADE_COMPONENTS[activeGame] : null
  const activeOption = activeGame
    ? ARCADE_OPTIONS.find((option) => option.id === activeGame)!
    : null

  React.useEffect(() => {
    const handleFullscreenChange = () => {
      setFullscreenActive(
        targetRef.current !== null &&
          document.fullscreenElement === targetRef.current
      )
    }
    handleFullscreenChange()
    document.addEventListener("fullscreenchange", handleFullscreenChange)
    return () =>
      document.removeEventListener("fullscreenchange", handleFullscreenChange)
  }, [targetRef])

  React.useEffect(() => {
    if (page === "games" && activeGame) return
    rootRef.current?.focus({ preventScroll: true })
  }, [activeGame, page])

  React.useEffect(() => {
    if (!fullscreenActive) return
    const root = rootRef.current
    if (!root) return
    const gameFocus = root.querySelector<HTMLElement>(
      "[data-arcade-game-focus]:not([disabled])"
    )
    const focusTarget = gameFocus ?? root
    focusTarget.focus({ preventScroll: true })
  }, [activeGame, fullscreenActive, page])

  const handleExit = () => {
    if (
      targetRef.current !== null &&
      document.fullscreenElement === targetRef.current
    ) {
      void document.exitFullscreen().catch(() => undefined)
    }
    onExit()
  }
  const handleExitRef = React.useRef(handleExit)
  React.useEffect(() => {
    handleExitRef.current = handleExit
  })

  const handleBack = () => {
    if (page === "games" && activeGame) {
      setActiveGame(null)
      return
    }
    setPage("home")
  }

  const handleDisplayModeChange = (mode: ArcadeDisplayMode) => {
    setDisplayMode(mode)
    const target = targetRef.current!
    if (mode === "fullscreen") {
      if (document.fullscreenElement === target) return
      if (typeof target.requestFullscreen === "function") {
        void target.requestFullscreen().catch(() => undefined)
      }
      return
    }
    if (document.fullscreenElement === target) {
      void document.exitFullscreen().catch(() => undefined)
    }
  }

  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      if (document.fullscreenElement) return
      event.preventDefault()
      if (page === "home") {
        handleExitRef.current()
        return
      }
      if (page === "settings") {
        setPage("home")
        return
      }
      if (activeGame) {
        setActiveGame(null)
        return
      }
      setPage("home")
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [activeGame, page])

  const subtitle =
    page === "home"
      ? "Main menu"
      : page === "settings"
        ? "Settings"
        : activeOption
          ? `Now playing · ${activeOption.title}`
          : "Start game"
  const viewKey = page === "games" && activeGame ? `play-${activeGame}` : page

  return (
    <motion.div
      ref={rootRef}
      role="region"
      aria-label="Pocket Arcade"
      tabIndex={-1}
      initial={reduceMotion ? false : { opacity: 0, scale: 0.985 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.985 }}
      transition={
        reduceMotion ? { duration: 0 } : { duration: 0.2, ease: "easeOut" }
      }
      className="absolute inset-0 z-40 flex h-full min-h-0 w-full flex-col overflow-hidden bg-background text-foreground outline-none"
    >
      <header className="relative z-20 flex shrink-0 items-center gap-2 border-b border-border bg-card/70 px-3 py-2.5 sm:px-4">
        {page !== "home" ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleBack}
          >
            <ArrowLeft aria-hidden="true" />
            {page === "games" && activeGame ? "Back to games" : "Back"}
          </Button>
        ) : (
          <span
            aria-hidden="true"
            className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/50"
          >
            <Gamepad2 className="size-4" />
          </span>
        )}
        <div className="min-w-0 flex-1 px-1">
          <p className="truncate font-mono text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
            {subtitle}
          </p>
          <h1 className="truncate font-heading text-base font-semibold tracking-tight">
            Pocket Arcade
          </h1>
        </div>
        {page !== "home" ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExit}
          >
            <LogOut aria-hidden="true" />
            Exit game
          </Button>
        ) : null}
      </header>

      <div className="relative min-h-0 flex-1 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_18%,color-mix(in_oklab,var(--sky)_16%,transparent),transparent_44%),radial-gradient(circle_at_82%_82%,color-mix(in_oklab,var(--violet)_16%,transparent),transparent_46%)]"
        />
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={viewKey}
            initial={reduceMotion ? false : { opacity: 0, y: 10, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              reduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: -10, scale: 0.985 }
            }
            transition={
              reduceMotion
                ? { duration: 0 }
                : { duration: 0.16, ease: "easeOut" }
            }
            className="relative z-10 h-full min-h-0 w-full p-3 sm:p-5"
          >
            {page === "home" ? (
              <ArcadeHome
                displayMode={displayMode}
                reduceMotion={reduceMotion}
                onStartGame={() => setPage("games")}
                onOpenSettings={() => setPage("settings")}
                onExit={handleExit}
              />
            ) : null}

            {page === "games" && activeGame && ActiveGame ? (
              <div className="flex h-full min-h-0 w-full justify-center">
                <ActiveGame />
              </div>
            ) : null}

            {page === "games" && !activeGame ? (
              <ArcadeGameList
                reduceMotion={reduceMotion}
                onPlay={setActiveGame}
              />
            ) : null}

            {page === "settings" ? (
              <ArcadeSettings
                displayMode={displayMode}
                fullscreenSupported={fullscreenSupported}
                animations={animations}
                onDisplayModeChange={handleDisplayModeChange}
                onAnimationsChange={setAnimations}
              />
            ) : null}
          </motion.div>
        </AnimatePresence>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {fullscreenActive
          ? "Native full screen active"
          : `Display mode: ${displayMode}`}
      </p>
    </motion.div>
  )
}
