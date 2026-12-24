import { Star } from "lucide-react"

import { describeRating } from "@/lib/library/library"
import { cn } from "@/lib/utils"

const STARS = [1, 2, 3, 4, 5]

type RatingStarsProps = {
  rating: number | null
  className?: string
}

/** Five-star rating display with fractional clipping and an accessible label. */
export function RatingStars({ rating, className }: RatingStarsProps) {
  if (rating === null) {
    return (
      <span className={cn("text-xs text-muted-foreground", className)}>
        {describeRating(null)}
      </span>
    )
  }

  const clamped = Math.min(5, Math.max(0, rating))
  const width = `${(clamped / 5) * 100}%`

  return (
    <span
      role="img"
      aria-label={describeRating(rating)}
      className={cn("inline-flex items-center gap-1.5", className)}
    >
      <span aria-hidden="true" className="relative inline-flex">
        <span className="flex text-muted-foreground/35">
          {STARS.map((star) => (
            <Star key={star} className="size-3.5" />
          ))}
        </span>
        <span
          className="absolute inset-y-0 left-0 flex overflow-hidden text-amber-500"
          style={{ width }}
        >
          {STARS.map((star) => (
            <Star key={star} className="size-3.5 shrink-0 fill-current" />
          ))}
        </span>
      </span>
      <span className="text-xs font-medium text-foreground tabular-nums">
        {rating.toFixed(1)}
      </span>
    </span>
  )
}
