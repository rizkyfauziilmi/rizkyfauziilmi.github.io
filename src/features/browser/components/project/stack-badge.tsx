import { Badge } from "@/components/ui/badge"
import { TechIcon } from "@/features/browser/components/project/tech-icon"

type StackBadgeProps = {
  name: string
  onClick?: () => void
}

export function StackBadge({ name, onClick }: StackBadgeProps) {
  return (
    <Badge
      variant="secondary"
      interactive={Boolean(onClick)}
      render={
        onClick ? (
          <button
            type="button"
            aria-label={`Filter by stack ${name}`}
            title={`Filter by stack ${name}`}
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
