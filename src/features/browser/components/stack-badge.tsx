import { Badge } from "@/components/ui/badge"
import { TechIcon } from "@/features/browser/components/tech-icon"

export function StackBadge({ name }: { name: string }) {
  return (
    <Badge variant="secondary">
      <TechIcon name={name} />
      {name}
    </Badge>
  )
}
