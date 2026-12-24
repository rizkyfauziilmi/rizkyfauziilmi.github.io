import { ArrowRight, Search } from "lucide-react"

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { normalizeQuery } from "@/lib/browser/browser"
import { cn } from "@/lib/utils"

type KseSearchFormProps = {
  id?: string
  value: string
  onChange: (value: string) => void
  onSubmit: (query: string) => void
  size?: "hero" | "compact"
  autoFocus?: boolean
  className?: string
}

/** Controlled KSE search input in hero or compact toolbar sizing. */
export function KseSearchForm({
  id,
  value,
  onChange,
  onSubmit,
  size = "hero",
  autoFocus = false,
  className,
}: KseSearchFormProps) {
  const hero = size === "hero"

  return (
    <form
      role="search"
      className={cn("w-full", className)}
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit(normalizeQuery(value))
      }}
    >
      <InputGroup
        variant={hero ? "search" : "default"}
        className={cn(
          !hero && "h-8 rounded-full bg-card pr-0.5 pl-0.5 dark:bg-card"
        )}
      >
        <InputGroupAddon
          align="inline-start"
          className={cn(hero ? "pl-4" : "pl-2.5")}
        >
          <Search
            className={cn(
              "text-muted-foreground",
              hero ? "size-5" : "size-3.5"
            )}
          />
        </InputGroupAddon>
        <InputGroupInput
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={hero ? "Search Rizky's projects..." : "Search KSE"}
          aria-label="Search KSE"
          autoComplete="off"
          spellCheck={false}
          autoFocus={autoFocus}
        />
        <InputGroupAddon align="inline-end" className={cn(hero && "pr-1.5")}>
          <InputGroupButton
            type="submit"
            variant={hero ? "default" : "ghost"}
            size={hero ? "icon-sm" : "icon-xs"}
            shape="circle"
            aria-label="Search"
            className={cn(hero && "size-9")}
          >
            <ArrowRight />
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </form>
  )
}
