import * as React from "react"

import { Button } from "@/components/ui/button"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item"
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
    <ItemGroup className="mt-2 gap-1">
      {sites.map((site) => (
        <Item
          key={site.id}
          variant="interactive"
          className="h-auto w-full flex-col items-start rounded-2xl p-3 text-left whitespace-normal hover:bg-tile/70"
          render={
            <Button
              type="button"
              variant="ghost"
              size="auto"
              onClick={() => onOpenSite(site.url)}
            />
          }
        >
          <ItemMedia className="mt-0.5 items-start">
            <SiteMark mark={site.mark} accent={site.accent} size="md" />
          </ItemMedia>
          <ItemContent className="min-w-0 flex-1 gap-1">
            <ItemDescription className="font-mono text-[11px]">
              {getSiteAddress(site)}
            </ItemDescription>
            <ItemTitle className="block w-full font-heading text-base font-semibold tracking-tight text-foreground">
              <HighlightedText
                text={`${site.name} — ${site.tagline}`}
                query={query}
              />
            </ItemTitle>
            <ItemDescription className="line-clamp-none text-sm leading-relaxed">
              <HighlightedText text={site.summary} query={query} />
            </ItemDescription>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {site.stack.slice(0, 4).map((item) => (
                <StackBadge key={item} name={item} />
              ))}
            </div>
          </ItemContent>
        </Item>
      ))}
    </ItemGroup>
  )
}
