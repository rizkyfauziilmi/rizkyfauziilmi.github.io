import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { TechIcon } from "@/features/browser/components/project/tech-icon"

type StackBadgeProps = {
  name: string
  onClick?: () => void
}

/** Tech-stack badge with its icon, optionally clickable to filter by stack. */
export function StackBadge({ name, onClick }: StackBadgeProps) {
  return (
    <Badge
      variant="secondary"
      interactive={Boolean(onClick)}
      render={
        onClick ? (
          <Button
            type="button"
            variant="ghost"
            size="auto"
            aria-label={`Filter by stack ${name}`}
            title={`Filter by stack ${name}`}
            className="h-5 gap-1 rounded-4xl px-2 py-0.5 text-xs font-medium"
          />
        ) : undefined
      }
      onClick={onClick}
    >
      <TechIcon name={name} />
      {name}
    </Badge>
  )
}
