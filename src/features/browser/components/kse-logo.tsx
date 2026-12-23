import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const TILES = [
  { letter: "K", tone: "bg-mint" },
  { letter: "S", tone: "bg-sky" },
  { letter: "E", tone: "bg-violet" },
] as const

type KseLogoProps = {
  size?: "sm" | "lg"
  className?: string
  onHome?: () => void
}

export function KseLogo({ size = "sm", className, onHome }: KseLogoProps) {
  const logo = (
    <span
      role="img"
      aria-label="KSE — Kyra Search Engine"
      className={cn(
        "inline-flex shrink-0 items-center",
        size === "lg" ? "gap-2" : "gap-1",
        !onHome && className
      )}
    >
      {TILES.map(({ letter, tone }) => (
        <span
          key={letter}
          aria-hidden="true"
          className={cn(
            "inline-flex items-center justify-center font-heading font-bold text-primary-foreground select-none",
            tone,
            size === "lg"
              ? "size-12 rounded-2xl text-2xl"
              : "size-6 rounded-lg text-xs"
          )}
        >
          {letter}
        </span>
      ))}
    </span>
  )

  if (!onHome) return logo

  return (
    <Button
      type="button"
      variant="ghost"
      size="auto"
      aria-label="Go to KSE home"
      className={cn("rounded-xl", className)}
      onClick={onHome}
    >
      {logo}
    </Button>
  )
}
