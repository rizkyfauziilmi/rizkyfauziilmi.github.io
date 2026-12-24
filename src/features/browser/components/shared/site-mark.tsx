import type { SiteAccent } from "@/lib/browser/projects"
import { cn } from "@/lib/utils"

/** Background classes for project mark tiles. */
export const ACCENT_TILE: Record<SiteAccent, string> = {
  mint: "bg-mint",
  sky: "bg-sky",
  violet: "bg-violet",
  rose: "bg-rose",
}

/** Panel border/background classes for project detail fallbacks. */
export const ACCENT_PANEL: Record<SiteAccent, string> = {
  mint: "border-mint/25 bg-mint/10",
  sky: "border-sky/25 bg-sky/10",
  violet: "border-violet/25 bg-violet/10",
  rose: "border-rose/25 bg-rose/10",
}

const SIZES = {
  xs: "size-5 rounded-md text-[9px]",
  sm: "size-7 rounded-lg text-[11px]",
  md: "size-10 rounded-xl text-sm",
  lg: "size-16 rounded-2xl text-xl",
} as const

type SiteMarkProps = {
  mark: string
  accent: SiteAccent
  size?: keyof typeof SIZES
  className?: string
}

/** Renders a project's initial mark in its accent color at a preset size. */
export function SiteMark({
  mark,
  accent,
  size = "md",
  className,
}: SiteMarkProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center font-heading font-bold tracking-tight text-primary-foreground select-none",
        ACCENT_TILE[accent],
        SIZES[size],
        className
      )}
    >
      {mark}
    </span>
  )
}
