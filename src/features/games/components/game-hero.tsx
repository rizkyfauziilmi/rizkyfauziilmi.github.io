import * as React from "react"
import {
  CalendarDays,
  ExternalLink,
  Gamepad2,
  Play,
  Sparkles,
  TriangleAlert,
} from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  artworkTone,
  gameArtworkSeed,
} from "@/features/games/components/game-artwork"
import type { Game } from "@/lib/games/catalog"
import { buildSteamRunUrl, buildSteamStoreUrl } from "@/lib/games/games"
import { cn } from "@/lib/utils"

const STEAM_LAUNCH_TIMEOUT_MS = 2500

function getReleaseYear(releaseDate: string) {
  const commaIndex = releaseDate.lastIndexOf(",")
  return commaIndex === -1
    ? releaseDate
    : releaseDate.slice(commaIndex + 1).trim()
}

type GameBackdropProps = {
  game: Game
  failed: boolean
  onError: () => void
}

function GameBackdrop({ game, failed, onError }: GameBackdropProps) {
  const src = game.kind === "steam" ? game.heroImage : null

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={`${game.title} artwork`}
        className={cn(
          "absolute inset-0 bg-linear-to-br",
          artworkTone(gameArtworkSeed(game))
        )}
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_25%_30%,color-mix(in_oklab,var(--foreground)_8%,transparent),transparent_42%),radial-gradient(circle_at_80%_70%,color-mix(in_oklab,var(--foreground)_5%,transparent),transparent_45%)]"
        />
        <Gamepad2
          aria-hidden="true"
          className="absolute right-8 bottom-8 size-32 text-foreground/5 sm:size-44"
        />
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={`${game.title} artwork`}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={onError}
      className="absolute inset-0 size-full object-cover object-center"
    />
  )
}

function GameLogo({ game, overArtwork }: { game: Game; overArtwork: boolean }) {
  const [failed, setFailed] = React.useState(false)
  const src = game.kind === "steam" ? game.logoImage : null

  if (!src || failed) {
    return (
      <h2
        id="game-hero-title"
        className={cn(
          "max-w-md font-heading text-2xl leading-[0.95] font-semibold tracking-tight text-balance uppercase sm:text-3xl @3xl/games:text-right @3xl/games:text-4xl",
          overArtwork
            ? "text-white drop-shadow-[0_2px_18px_rgba(0,0,0,0.7)]"
            : "text-foreground"
        )}
      >
        {game.title}
      </h2>
    )
  }

  return (
    <h2
      id="game-hero-title"
      className="w-full max-w-[20rem] @3xl/games:max-w-[28rem]"
    >
      <span className="sr-only">{game.title}</span>
      <img
        src={src}
        alt=""
        aria-hidden="true"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={cn(
          "ml-auto max-h-24 w-auto max-w-full object-contain object-right @3xl/games:max-h-36",
          overArtwork
            ? "drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)]"
            : "drop-shadow-sm"
        )}
      />
    </h2>
  )
}

/** Featured game hero with artwork, metadata, and the single platform action. */
export function GameHero({
  game,
  onPlay,
}: {
  game: Game
  onPlay?: () => void
}) {
  const [backdropFailed, setBackdropFailed] = React.useState(false)
  const [steamLaunchFailed, setSteamLaunchFailed] = React.useState(false)
  const launchCleanupRef = React.useRef<(() => void) | null>(null)
  const overArtwork = game.kind === "steam" && !backdropFailed

  React.useEffect(() => {
    return () => launchCleanupRef.current?.()
  }, [])

  const handleSteamLaunch =
    game.kind === "steam"
      ? () => {
          const runUrl = buildSteamRunUrl(game.appId)
          if (!runUrl) return

          launchCleanupRef.current?.()
          setSteamLaunchFailed(false)

          const settle = () => {
            window.clearTimeout(timeoutId)
            window.removeEventListener("blur", settle)
            document.removeEventListener(
              "visibilitychange",
              handleVisibilityChange
            )
            launchCleanupRef.current = null
          }
          const handleVisibilityChange = () => {
            if (document.visibilityState === "hidden") settle()
          }

          launchCleanupRef.current = settle
          window.addEventListener("blur", settle)
          document.addEventListener("visibilitychange", handleVisibilityChange)
          const timeoutId = window.setTimeout(() => {
            settle()
            setSteamLaunchFailed(true)
          }, STEAM_LAUNCH_TIMEOUT_MS)

          try {
            window.location.assign(runUrl)
          } catch {
            settle()
            setSteamLaunchFailed(true)
          }
        }
      : undefined

  const storeUrl = game.kind === "steam" ? buildSteamStoreUrl(game.appId) : null
  const releaseYear = getReleaseYear(game.releaseDate)

  return (
    <section
      aria-labelledby="game-hero-title"
      className="relative isolate flex h-full min-h-[29rem] w-full flex-col justify-between overflow-hidden bg-background"
    >
      <GameBackdrop
        game={game}
        failed={backdropFailed}
        onError={() => setBackdropFailed(true)}
      />
      {overArtwork && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-linear-to-t from-black via-black/35 to-black/15"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-linear-to-r from-black/45 via-transparent to-black/45"
          />
        </>
      )}

      <div className="relative z-10 flex items-start justify-between gap-3 px-4 pt-4 sm:px-6 sm:pt-5">
        <h1
          className={cn(
            "inline-flex items-center gap-2 text-[10px] font-medium tracking-[0.22em] uppercase",
            overArtwork ? "text-white/55" : "text-muted-foreground"
          )}
        >
          <Gamepad2 aria-hidden="true" className="size-3.5" />
          Game Library
        </h1>
        <Badge
          variant="outline"
          className={cn(
            "h-6 gap-1.5 px-2.5 text-[10px] font-medium backdrop-blur-md",
            overArtwork
              ? "border-white/15 bg-black/35 text-white/80"
              : "border-border bg-card/75 text-foreground"
          )}
        >
          <Sparkles
            aria-hidden="true"
            className={cn(
              "size-3",
              overArtwork ? "text-white/60" : "text-muted-foreground"
            )}
          />
          {game.kind === "steam" ? "Steam favorite" : "5 mini games"}
        </Badge>
      </div>

      <div className="relative z-10 flex flex-col gap-5 px-4 pb-5 sm:px-6 sm:pb-6 @3xl/games:flex-row @3xl/games:items-end @3xl/games:justify-between">
        <dl
          className={cn(
            "order-2 grid w-fit shrink-0 grid-cols-2 overflow-hidden rounded-xl border shadow-xl backdrop-blur-md @3xl/games:order-1",
            overArtwork
              ? "border-white/10 bg-black/45 shadow-black/20"
              : "border-border bg-card/80 shadow-foreground/5"
          )}
        >
          <div className="flex min-w-[7.5rem] flex-col-reverse gap-1 px-4 py-3">
            <dt
              className={cn(
                "text-[9px] font-medium tracking-[0.16em] uppercase",
                overArtwork ? "text-white/45" : "text-muted-foreground"
              )}
            >
              Release year
            </dt>
            <dd
              className={cn(
                "font-heading text-lg leading-none font-semibold tabular-nums",
                overArtwork ? "text-white" : "text-foreground"
              )}
            >
              {releaseYear}
            </dd>
          </div>
          <div
            className={cn(
              "flex min-w-[5.5rem] flex-col-reverse gap-1 border-l px-4 py-3",
              overArtwork ? "border-white/10" : "border-border"
            )}
          >
            <dt
              className={cn(
                "text-[9px] font-medium tracking-[0.16em] uppercase",
                overArtwork ? "text-white/45" : "text-muted-foreground"
              )}
            >
              Genres
            </dt>
            <dd
              className={cn(
                "font-heading text-lg leading-none font-semibold tabular-nums",
                overArtwork ? "text-white" : "text-foreground"
              )}
            >
              {game.genres.length}
            </dd>
          </div>
        </dl>

        <div className="order-1 flex max-w-md min-w-0 flex-col gap-3.5 @3xl/games:order-2 @3xl/games:items-end">
          <GameLogo game={game} overArtwork={overArtwork} />
          <div className="flex flex-wrap items-center gap-1.5 @3xl/games:justify-end">
            {game.genres.map((genre) => (
              <Badge
                key={genre}
                variant="outline"
                className={cn(
                  "h-5 px-2 text-[10px] font-medium backdrop-blur-sm",
                  overArtwork
                    ? "border-white/15 bg-black/25 text-white/70"
                    : "border-border bg-card/70 text-muted-foreground"
                )}
              >
                {genre}
              </Badge>
            ))}
            <span
              className={cn(
                "inline-flex items-center gap-1 text-[10px]",
                overArtwork ? "text-white/45" : "text-muted-foreground"
              )}
            >
              <CalendarDays aria-hidden="true" className="size-3" />
              {game.releaseDate}
            </span>
          </div>
          <p
            className={cn(
              "text-xs leading-relaxed sm:text-sm",
              overArtwork ? "text-white/65" : "text-muted-foreground"
            )}
          >
            {game.shortDescription}
          </p>
          {game.kind === "steam" ? (
            <Button
              type="button"
              size="sm"
              onClick={handleSteamLaunch}
              className="h-9 rounded-lg px-4 text-xs font-semibold shadow-lg shadow-foreground/10"
            >
              <Gamepad2 aria-hidden="true" />
              Open in Steam
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={onPlay}
              className="h-9 rounded-lg px-4 text-xs font-semibold"
            >
              <Play aria-hidden="true" />
              Play
            </Button>
          )}
          {steamLaunchFailed && storeUrl && (
            <Alert
              className={cn(
                "gap-1.5",
                overArtwork &&
                  "border-white/15 bg-black/55 text-white backdrop-blur-md"
              )}
            >
              <TriangleAlert aria-hidden="true" />
              <AlertTitle>Steam didn't open</AlertTitle>
              <AlertDescription
                className={overArtwork ? "text-white/70" : undefined}
              >
                Steam may not be installed on this device. Open this game's
                store page in your browser instead.
              </AlertDescription>
              <div className="col-start-2">
                <a
                  href={storeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    buttonVariants({
                      variant: overArtwork ? "secondary" : "outline",
                      size: "sm",
                    }),
                    "h-8 rounded-lg text-xs font-semibold",
                    overArtwork && "bg-white/15 text-white hover:bg-white/25"
                  )}
                >
                  <ExternalLink aria-hidden="true" />
                  Open store page
                  <span className="sr-only">{" (opens in a new tab)"}</span>
                </a>
              </div>
            </Alert>
          )}
        </div>
      </div>
    </section>
  )
}
