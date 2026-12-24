import * as React from "react"
import { ShieldOff } from "lucide-react"
import { motion, useReducedMotion } from "motion/react"

import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { KseSearchForm } from "@/features/browser/components/search/kse-search-form"
import { KseLogo } from "@/features/browser/components/shared/kse-logo"
import { ProjectFilters } from "@/features/browser/components/search/project-filters"
import { SiteResults } from "@/features/browser/components/search/site-results"
import { TrySuggestions } from "@/features/browser/components/search/try-suggestions"
import {
  EMPTY_SITE_FILTERS,
  filterSites,
  getFilterOptions,
  isBarrelRollQuery,
  searchSites,
  type SiteFilters,
} from "@/lib/browser/browser"

type KseSearchPageProps = {
  query: string
  filters: SiteFilters
  onHome: () => void
  onSearch: (query: string, filters: SiteFilters) => void
  onFilterChange: (filters: SiteFilters) => void
  onOpenSite: (url: string) => void
}

/**
 * Search results view with theme/stack filters, suggestions, and the
 * reduced-motion-aware barrel-roll easter egg.
 */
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
            {baseResults.length === 0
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
                <Empty className="mt-4 rounded-2xl border-solid bg-card px-6 py-8">
                  <EmptyHeader>
                    <EmptyDescription>
                      No projects match these filters.
                    </EmptyDescription>
                  </EmptyHeader>
                  <EmptyContent>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      shape="circle"
                      onClick={() => onFilterChange({ themes: [], stacks: [] })}
                    >
                      Clear filters
                    </Button>
                  </EmptyContent>
                </Empty>
              )}
            </>
          )}

          {baseResults.length === 0 && (
            <Empty className="mt-6 rounded-3xl border-solid bg-card px-6 py-10">
              <EmptyHeader>
                <EmptyMedia className="inline-flex size-11 items-center justify-center rounded-2xl bg-tile text-muted-foreground">
                  <ShieldOff className="size-5" />
                </EmptyMedia>
                <EmptyTitle className="mt-2 font-heading text-lg font-semibold tracking-tight">
                  {barrelRoll
                    ? "Consider it rolled."
                    : "Nothing indexed for that."}
                </EmptyTitle>
                <EmptyDescription className="mt-0 max-w-sm leading-relaxed">
                  {barrelRoll
                    ? `No page matched “${query}”, but the search page did one full turn for you.`
                    : "KSE only searches pages built for KyraOS. Try a project name or a technology."}
                </EmptyDescription>
              </EmptyHeader>
              {!barrelRoll && (
                <EmptyContent>
                  <span className="font-mono text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
                    Try
                  </span>
                  <TrySuggestions
                    onSearch={(nextQuery) =>
                      onSearch(nextQuery, EMPTY_SITE_FILTERS)
                    }
                  />
                </EmptyContent>
              )}
            </Empty>
          )}
        </div>
      </div>
    </motion.div>
  )
}
