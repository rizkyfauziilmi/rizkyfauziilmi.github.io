import { Button } from "@/components/ui/button"
import { SUGGESTED_QUERIES } from "@/lib/browser/projects"
import { cn } from "@/lib/utils"

type TrySuggestionsProps = {
  onSearch: (query: string) => void
  className?: string
}

/** Renders the suggested search queries as quick-search buttons. */
export function TrySuggestions({ onSearch, className }: TrySuggestionsProps) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-center gap-1.5",
        className
      )}
    >
      {SUGGESTED_QUERIES.map((suggestion) => (
        <Button
          key={suggestion}
          type="button"
          variant="outline"
          size="xs"
          shape="circle"
          className="font-mono"
          onClick={() => onSearch(suggestion)}
        >
          {suggestion}
        </Button>
      ))}
    </div>
  )
}
