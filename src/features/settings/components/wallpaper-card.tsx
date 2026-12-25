import type { ReactNode } from "react"
import { Check } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type WallpaperCardProps = {
  label: string
  selected: boolean
  disabled?: boolean
  onSelect: () => void
  preview: ReactNode
  action?: ReactNode
}

/** Selectable wallpaper tile with an optional action control. */
export function WallpaperCard({
  label,
  selected,
  disabled = false,
  onSelect,
  preview,
  action,
}: WallpaperCardProps) {
  return (
    <div className="relative">
      <Button
        type="button"
        variant="outline"
        aria-label={label}
        aria-pressed={selected}
        disabled={disabled}
        onClick={onSelect}
        className={cn(
          "h-full w-full flex-col items-stretch gap-2 rounded-xl p-2 text-left whitespace-normal hover:bg-muted/40",
          selected &&
            "border-primary ring-2 ring-primary/40 hover:border-primary"
        )}
      >
        <div className="relative aspect-video overflow-hidden rounded-lg border border-border/60 bg-muted">
          {preview}
          {selected && (
            <span className="absolute top-1.5 left-1.5 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground shadow">
              <Check aria-hidden="true" className="size-3" />
            </span>
          )}
        </div>
        <span className="truncate px-1 pb-0.5 text-xs font-medium">
          {label}
        </span>
      </Button>
      {action}
    </div>
  )
}
