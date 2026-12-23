import * as React from "react"
import { ShieldOff } from "lucide-react"
import { motion, useReducedMotion } from "motion/react"

import { Button } from "@/components/ui/button"
import { KseSearchForm } from "@/features/browser/components/search/kse-search-form"
import { KseLogo } from "@/features/browser/components/shared/kse-logo"
import { ProjectFilters } from "@/features/browser/components/search/project-filters"
import { SiteResults } from "@/features/browser/components/search/site-results"
import { SnakeGame } from "@/features/browser/components/search/snake-game"
import { TrySuggestions } from "@/features/browser/components/search/try-suggestions"
import {
  EMPTY_SITE_FILTERS,
  filterSites,
  getFilterOptions,
  isBarrelRollQuery,
  isSnakeQuery,
  searchSites,
  type SiteFilters,
} from "@/lib/browser"

type KseSearchPageProps = {
  query: string
  filters: SiteFilters
  onHome: () => void
  onSearch: (query: string, filters: SiteFilters) => void
  onFilterChange: (filters: SiteFilters) => void
  onOpenSite: (url: string) => void
}

export function KseSearchPage({
  query,
  filters,
  onHome,
  onSearch,
  onFilterChange,
  onOpenSite,
}: KseSearchPageProps) {
  const [draft, setDraft] = React.useState(query)
  const reduceMotion = useReducedMotion()

  const barrelRoll = isBarrelRollQuery(query)
  const snake = isSnakeQuery(query)
  const spin = barrelRoll && !reduceMotion
  const baseResults = React.useMemo(() => searchSites(query), [query])
  const filterOptions = React.useMemo(
    () => getFilterOptions(baseResults),
    [baseResults]
  )
  const results = React.useMemo(
    () => filterSites(baseResults, filters),
    [baseResults, filters]
  )
  const activeFilterCount = filters.themes.length + filters.stacks.length

  return (
    <motion.div
      className="flex h-full min-h-0 flex-col bg-background"
      animate={spin ? { rotate: [0, 360] } : undefined}
      transition={spin ? { duration: 1.1, ease: "easeInOut" } : undefined}
    >
      <div className="flex shrink-0 items-center border-b border-border/70 bg-background">
        <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 sm:px-5">
          <KseLogo size="sm" onHome={onHome} />
          <div className="max-w-xl min-w-0 flex-1">
            <KseSearchForm
              value={draft}
              onChange={setDraft}
              onSubmit={(nextQuery) => onSearch(nextQuery, filters)}
              size="compact"
            />
          </div>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl px-4 py-4 sm:px-5">
          <p
            role="status"
            className="font-mono text-[11px] tracking-wide text-muted-foreground"
          >
            {snake
              ? "Secret page unlocked"
              : baseResults.length === 0
                ? `No pages for “${query}”`
                : query
                  ? activeFilterCount > 0
                    ? `${results.length} of ${baseResults.length} ${baseResults.length === 1 ? "page" : "pages"} for “${query}”`
                    : `${results.length} ${results.length === 1 ? "page" : "pages"} for “${query}”`
                  : activeFilterCount > 0
                    ? `${results.length} of ${baseResults.length} indexed pages`
                    : `${results.length} ${results.length === 1 ? "page" : "pages"} indexed`}
          </p>

          {baseResults.length > 0 && (
            <>
              <ProjectFilters
                options={filterOptions}
                filters={filters}
                onChange={onFilterChange}
              />

              {results.length > 0 ? (
                <SiteResults
                  sites={results}
                  query={query}
                  onOpenSite={onOpenSite}
                />
              ) : (
                <div className="mt-4 flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-6 py-8 text-center">
                  <p className="text-sm text-muted-foreground">
                    No projects match these filters.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    shape="circle"
                    onClick={() => onFilterChange({ themes: [], stacks: [] })}
                  >
                    Clear filters
                  </Button>
                </div>
              )}
            </>
          )}

          {baseResults.length === 0 && snake && (
            <>
              <SnakeGame />
              <div className="mt-5 flex flex-col items-center gap-2">
                <span className="font-mono text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
                  Try
                </span>
                <TrySuggestions
                  onSearch={(nextQuery) =>
                    onSearch(nextQuery, EMPTY_SITE_FILTERS)
                  }
                />
              </div>
            </>
          )}

          {baseResults.length === 0 && !snake && (
            <div className="mt-6 flex flex-col items-center rounded-3xl border border-border bg-card px-6 py-10 text-center">
              <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-tile text-muted-foreground">
                <ShieldOff className="size-5" />
              </span>
              <h2 className="mt-4 font-heading text-lg font-semibold tracking-tight">
                {barrelRoll
                  ? "Consider it rolled."
                  : "Nothing indexed for that."}
              </h2>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
                {barrelRoll
                  ? `No page matched “${query}”, but the search page did one full turn for you.`
                  : "KSE only searches pages built for KyraOS. Try a project name or a technology."}
              </p>
              {!barrelRoll && (
                <div className="mt-4 flex flex-col items-center gap-2">
                  <span className="font-mono text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
                    Try
                  </span>
                  <TrySuggestions
                    onSearch={(nextQuery) =>
                      onSearch(nextQuery, EMPTY_SITE_FILTERS)
                    }
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  )
}
