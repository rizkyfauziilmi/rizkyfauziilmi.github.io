import * as React from "react"

import { Button } from "@/components/ui/button"
import { SiteMark } from "@/features/browser/components/shared/site-mark"
import { StackBadge } from "@/features/browser/components/project/stack-badge"
import { getSiteAddress, highlightTerms } from "@/lib/browser/browser"
import type { SiteEntry } from "@/lib/browser/projects"

type SiteResultsProps = {
  sites: SiteEntry[]
  query: string
  onOpenSite: (url: string) => void
}

function HighlightedText({ text, query }: { text: string; query: string }) {
  return highlightTerms(text, query).map((segment, index) =>
    segment.match ? (
      <mark
        key={index}
        className="rounded-sm bg-mint/25 px-0.5 text-foreground"
      >
        {segment.text}
      </mark>
    ) : (
      <React.Fragment key={index}>{segment.text}</React.Fragment>
    )
  )
}

/** Ranked project results with query-term highlighting. */
export function SiteResults({ sites, query, onOpenSite }: SiteResultsProps) {
  return (
    <ol className="mt-2 flex flex-col gap-1">
      {sites.map((site) => (
        <li key={site.id}>
          <Button
            type="button"
            variant="ghost"
            size="auto"
            className="h-auto w-full flex-col items-start rounded-2xl p-3 text-left whitespace-normal hover:bg-tile/70"
            onClick={() => onOpenSite(site.url)}
          >
            <span className="flex w-full items-start gap-3">
              <SiteMark
                mark={site.mark}
                accent={site.accent}
                size="md"
                className="mt-0.5"
              />
              <span className="min-w-0 flex-1 space-y-1">
                <span className="block font-mono text-[11px] text-muted-foreground">
                  {getSiteAddress(site)}
                </span>
                <span className="block font-heading text-base font-semibold tracking-tight text-foreground">
                  <HighlightedText
                    text={`${site.name} — ${site.tagline}`}
                    query={query}
                  />
                </span>
                <span className="block text-sm leading-relaxed text-muted-foreground">
                  <HighlightedText text={site.summary} query={query} />
                </span>
                <span className="mt-2 flex flex-wrap gap-1.5">
                  {site.stack.slice(0, 4).map((item) => (
                    <StackBadge key={item} name={item} />
                  ))}
                </span>
              </span>
            </span>
          </Button>
        </li>
      ))}
    </ol>
  )
}
