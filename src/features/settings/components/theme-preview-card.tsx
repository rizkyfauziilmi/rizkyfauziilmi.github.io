import { Check, Moon, Sun, type LucideIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { getWallpaperFitStyle, type WallpaperFit } from "@/lib/wallpapers/fit"
import type { ResolvedTheme } from "@/lib/system/theme"
import { cn } from "@/lib/utils"

type ThemePreviewChrome = {
  label: string
  icon: LucideIcon
  bar: string
  line: string
  dot: string
  dock: string
  dockTile: string
  activeTile: string
  previewBorder: string
}

const THEME_PREVIEWS: Record<ResolvedTheme, ThemePreviewChrome> = {
  light: {
    label: "Light",
    icon: Sun,
    bar: "bg-white/80",
    line: "bg-neutral-900/20",
    dot: "bg-[#1f8a5d]",
    dock: "bg-white/75",
    dockTile: "bg-neutral-900/15",
    activeTile: "bg-[#1f8a5d]",
    previewBorder: "border-black/10",
  },
  dark: {
    label: "Dark",
    icon: Moon,
    bar: "bg-neutral-900/75",
    line: "bg-white/25",
    dot: "bg-[#a8e6c0]",
    dock: "bg-neutral-900/70",
    dockTile: "bg-white/15",
    activeTile: "bg-[#a8e6c0]",
    previewBorder: "border-white/10",
  },
}

type ThemePreviewCardProps = {
  theme: ResolvedTheme
  active: boolean
  wallpaperUrl: string
  wallpaperLoading?: boolean
  fit: WallpaperFit
  onSelect: (theme: ResolvedTheme) => void
}

/** Clickable desktop preview card for choosing the light or dark theme. */
export function ThemePreviewCard({
  theme,
  active,
  wallpaperUrl,
  wallpaperLoading = false,
  fit,
  onSelect,
}: ThemePreviewCardProps) {
  const preview = THEME_PREVIEWS[theme]
  const Icon = preview.icon

  return (
    <Button
      type="button"
      variant="outline"
      aria-label={preview.label}
      aria-pressed={active}
      onClick={() => onSelect(theme)}
      className={cn(
        "h-auto w-full flex-col items-stretch gap-3 rounded-xl p-2.5 text-left whitespace-normal hover:bg-muted/40",
        active && "border-primary ring-2 ring-primary/40 hover:border-primary"
      )}
    >
      <div
        className={cn(
          "relative aspect-[16/10] overflow-hidden rounded-lg border bg-muted",
          preview.previewBorder
        )}
        style={{
          ...getWallpaperFitStyle(fit),
          ...(wallpaperLoading
            ? {}
            : { backgroundImage: `url("${wallpaperUrl}")` }),
        }}
      >
        {wallpaperLoading && (
          <Skeleton className="absolute inset-0 rounded-none" />
        )}
        <div
          className={cn(
            "absolute inset-x-2 top-2 flex h-4 items-center gap-1 rounded-md px-1.5",
            preview.bar
          )}
        >
          <span className={cn("size-1.5 rounded-sm", preview.dot)} />
          <span className={cn("h-1 w-8 rounded-full", preview.line)} />
          <span className={cn("ml-auto h-1 w-4 rounded-full", preview.line)} />
        </div>
        <div className="absolute inset-x-0 bottom-1.5 flex justify-center">
          <div
            className={cn(
              "flex items-center gap-1 rounded-md px-1.5 py-1",
              preview.dock
            )}
          >
            <span className={cn("size-2 rounded-[3px]", preview.activeTile)} />
            <span className={cn("size-2 rounded-[3px]", preview.dockTile)} />
            <span className={cn("size-2 rounded-[3px]", preview.dockTile)} />
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2 px-0.5 pb-0.5">
        <span className="flex size-7 items-center justify-center rounded-md bg-tile text-foreground">
          <Icon aria-hidden="true" className="size-3.5" />
        </span>
        <span className="flex-1 text-sm font-medium">{preview.label}</span>
        {active && <Check aria-hidden="true" className="size-4 text-primary" />}
      </div>
    </Button>
  )
}
