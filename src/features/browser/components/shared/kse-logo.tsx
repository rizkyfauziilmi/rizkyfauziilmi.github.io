import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type KseLogoProps = {
  size?: "sm" | "lg"
  className?: string
  onHome?: () => void
}

/** Renders the KSE logo, optionally wrapped as a home button. */
export function KseLogo({ size = "sm", className, onHome }: KseLogoProps) {
  const logo = (
    <span
      role="img"
      aria-label="KSE — Kyra Search Engine"
      className={cn("inline-flex shrink-0 items-center", !onHome && className)}
    >
      <img
        src="/kse-logo.png"
        alt=""
        aria-hidden="true"
        draggable={false}
        className={cn(
          "shrink-0 object-contain select-none",
          size === "lg" ? "size-16" : "size-7"
        )}
      />
    </span>
  )

  if (!onHome) return logo

  return (
    <Button
      type="button"
      variant="ghost"
      size="auto"
      aria-label="Go to KSE home"
      className={cn("rounded-xl p-1", className)}
      onClick={onHome}
    >
      {logo}
    </Button>
  )
}
