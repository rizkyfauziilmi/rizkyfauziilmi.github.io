import * as React from "react"
import { Sparkles } from "lucide-react"

import { Button } from "@/components/ui/button"
import { KseSearchForm } from "@/features/browser/components/search/kse-search-form"
import { KseLogo } from "@/features/browser/components/shared/kse-logo"
import { TrySuggestions } from "@/features/browser/components/search/try-suggestions"
import { normalizeQuery, searchSites } from "@/lib/browser/browser"
import { PROJECT_SITES } from "@/lib/browser/projects"

type KseHomePageProps = {
  onSearch: (query: string) => void
  onOpenSite: (url: string) => void
  onLucky: () => void
}

/** KSE home with search, suggestions, and an "I'm Feeling Lucky" project pick. */
export function KseHomePage({
  onSearch,
  onOpenSite,
  onLucky,
}: KseHomePageProps) {
  const [query, setQuery] = React.useState("")
  const formId = React.useId()

  const handleLucky = () => {
    const normalized = normalizeQuery(query)
    if (!normalized) {
      onLucky()
      return
    }
    const [top] = searchSites(normalized)
    if (top) {
      onOpenSite(top.url)
      return
    }
    onSearch(normalized)
  }

  return (
    <div className="flex min-h-full flex-col items-center justify-center bg-background px-6 py-10 text-center">
      <KseLogo size="lg" />
      <div className="mt-5 space-y-1.5">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Kyra Search Engine
        </h1>
        <p className="text-sm text-muted-foreground">
          Search Rizky&apos;s projects without leaving KyraOS.
        </p>
      </div>

      <div className="mt-6 w-full max-w-xl">
        <KseSearchForm
          id={formId}
          value={query}
          onChange={setQuery}
          onSubmit={onSearch}
          autoFocus
        />
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => onSearch("")}
          >
            Search all
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={handleLucky}>
            <Sparkles />
            I&apos;m Feeling Lucky
          </Button>
        </div>
      </div>

      <div className="mt-7 flex flex-wrap items-center justify-center gap-1.5">
        <span className="mr-1 font-mono text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
          Try
        </span>
        <TrySuggestions onSearch={onSearch} />
      </div>

      <p className="mt-8 flex items-center justify-center gap-2 font-mono text-[10px] text-muted-foreground">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-mint" />
        {PROJECT_SITES.length} public pages · Only pages built for KyraOS are
        indexed.
      </p>
    </div>
  )
}
