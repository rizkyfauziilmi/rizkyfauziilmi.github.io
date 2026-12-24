import * as React from "react"
import { ArrowLeft, ArrowUpRight } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"
import { ProjectReadme } from "@/features/browser/components/project/project-readme"
import { StackBadge } from "@/features/browser/components/project/stack-badge"
import { GitHubIcon } from "@/features/browser/components/project/tech-icon"
import {
  ACCENT_PANEL,
  ACCENT_TILE,
  SiteMark,
} from "@/features/browser/components/shared/site-mark"
import { buildSearchUrl, getSiteAddress } from "@/lib/browser/browser"
import type { SiteEntry } from "@/lib/browser/projects"
import { fetchProjectReadme } from "@/lib/browser/readme"
import { cn } from "@/lib/utils"

type ProjectSitePageProps = {
  site: SiteEntry
  onHome: () => void
  onNavigate: (url: string) => void
}

type ReadmeResult = {
  repo: string
  markdown: string | null
}

/** Loads a project's README with abort-on-unmount and stale-result protection. */
function useProjectReadme(repo: string | undefined) {
  const [result, setResult] = React.useState<ReadmeResult | null>(null)

  React.useEffect(() => {
    if (!repo) return
    const controller = new AbortController()
    let active = true
    fetchProjectReadme(repo, controller.signal).then((markdown) => {
      if (active) {
        setResult({ repo, markdown })
      }
    })
    return () => {
      active = false
      controller.abort()
    }
  }, [repo])

  if (!repo) return { status: "unavailable" as const }
  if (result?.repo !== repo) return { status: "loading" as const }
  if (!result.markdown) return { status: "unavailable" as const }
  return { status: "ready" as const, markdown: result.markdown }
}

function getThemeFilterUrl(theme: string): string {
  return buildSearchUrl("", { themes: [theme], stacks: [] })
}

function getStackFilterUrl(stack: string): string {
  return buildSearchUrl("", { themes: [], stacks: [stack] })
}

function ThemeFilterBadge({
  theme,
  onNavigate,
}: {
  theme: string
  onNavigate: (url: string) => void
}) {
  return (
    <Badge
      variant="outline"
      interactive
      render={
        <button
          type="button"
          aria-label={`Filter by theme ${theme}`}
          title={`Filter by theme ${theme}`}
        />
      }
      onClick={() => onNavigate(getThemeFilterUrl(theme))}
    >
      {theme}
    </Badge>
  )
}

function ProjectMetaStrip({
  site,
  onNavigate,
}: {
  site: SiteEntry
  onNavigate: (url: string) => void
}) {
  return (
    <div className="border-b border-border/70 bg-card/30">
      <div className="mx-auto flex w-full max-w-3xl flex-wrap items-center gap-x-5 gap-y-2 px-6 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-0.5 font-mono text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
            Theme
          </span>
          {site.themes.map((theme) => (
            <ThemeFilterBadge
              key={theme}
              theme={theme}
              onNavigate={onNavigate}
            />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-0.5 font-mono text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
            Tech stack
          </span>
          {site.stack.map((item) => (
            <StackBadge
              key={item}
              name={item}
              onClick={() => onNavigate(getStackFilterUrl(item))}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

/**
 * Project page shell: shows the meta strip and either the fetched README or
 * the local details fallback when no README is available.
 */
export function ProjectSitePage({
  site,
  onHome,
  onNavigate,
}: ProjectSitePageProps) {
  const readme = useProjectReadme(site.repo)

  return (
    <article className="flex min-h-full flex-col bg-background">
      <header className="flex items-center justify-between gap-3 border-b border-border/70 px-5 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <SiteMark mark={site.mark} accent={site.accent} size="sm" />
          <span className="truncate text-sm font-medium">{site.name}</span>
          <span className="hidden truncate font-mono text-[10px] text-muted-foreground sm:inline">
            / {getSiteAddress(site)}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {site.repo && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                window.open(
                  `https://github.com/${site.repo}`,
                  "_blank",
                  "noopener,noreferrer"
                )
              }
            >
              <GitHubIcon />
              Open in GitHub
            </Button>
          )}
          <Button type="button" variant="secondary" size="sm" onClick={onHome}>
            <ArrowLeft />
            Back to KSE
          </Button>
        </div>
      </header>

      {readme.status !== "unavailable" && (
        <ProjectMetaStrip site={site} onNavigate={onNavigate} />
      )}

      {readme.status === "loading" && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-20 text-center"
        >
          <Spinner className="size-5 text-muted-foreground" />
          <p className="font-mono text-xs text-muted-foreground">
            {`Loading ${site.name} README…`}
          </p>
        </div>
      )}

      {readme.status === "ready" && (
        <ProjectReadme
          site={site}
          markdown={readme.markdown}
          onNavigate={onNavigate}
        />
      )}

      {readme.status === "unavailable" && (
        <ProjectSiteDetails
          site={site}
          onHome={onHome}
          onNavigate={onNavigate}
        />
      )}
    </article>
  )
}

/** Offline/local summary shown when a project README cannot be loaded. */
export function ProjectSiteDetails({
  site,
  onHome,
  onNavigate,
}: Pick<ProjectSitePageProps, "site" | "onHome" | "onNavigate">) {
  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-6 py-8">
      <Card
        variant="panel"
        className={cn(
          "gap-0 border p-6 ring-0 sm:p-8",
          ACCENT_PANEL[site.accent]
        )}
      >
        <div className="flex items-start gap-4">
          <SiteMark mark={site.mark} accent={site.accent} size="lg" />
          <div className="min-w-0">
            <p className="font-mono text-[11px] break-words text-muted-foreground">
              {getSiteAddress(site)}
              {site.repo ? ` · ${site.repo}` : ""}
            </p>
            <h1 className="mt-1.5 font-heading text-3xl font-semibold tracking-tight">
              {site.name}
            </h1>
            <p className="mt-2 text-base text-foreground/80">{site.tagline}</p>
          </div>
        </div>
        <p className="mt-5 text-sm leading-relaxed text-foreground/80">
          {site.summary}
        </p>
        <div className="mt-4 flex flex-wrap gap-1.5 font-mono text-[10px] text-muted-foreground">
          <Badge
            variant="secondary"
            className="rounded-full bg-card/70 px-2 py-0.5 text-[10px] font-normal text-muted-foreground"
          >
            {site.year}
          </Badge>
          <Badge
            variant="secondary"
            className="rounded-full bg-card/70 px-2 py-0.5 text-[10px] font-normal text-muted-foreground"
          >
            {site.status}
          </Badge>
        </div>
      </Card>

      <div className="mt-8 grid gap-8 sm:grid-cols-[1.4fr_1fr]">
        <section>
          <h2 className="font-mono text-[10px] tracking-[0.2em] text-muted-foreground uppercase">
            What it does
          </h2>
          <ul className="mt-3 space-y-2.5">
            {site.highlights.map((highlight) => (
              <li key={highlight} className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-1.5 size-1.5 shrink-0 rounded-full",
                    ACCENT_TILE[site.accent]
                  )}
                />
                <span className="text-sm leading-relaxed text-foreground/85">
                  {highlight}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-5">
          <div>
            <h2 className="font-mono text-[10px] tracking-[0.2em] text-muted-foreground uppercase">
              Theme
            </h2>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {site.themes.map((theme) => (
                <ThemeFilterBadge
                  key={theme}
                  theme={theme}
                  onNavigate={onNavigate}
                />
              ))}
            </div>
          </div>
          <div>
            <h2 className="font-mono text-[10px] tracking-[0.2em] text-muted-foreground uppercase">
              Tech stack
            </h2>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {site.stack.map((item) => (
                <StackBadge
                  key={item}
                  name={item}
                  onClick={() => onNavigate(getStackFilterUrl(item))}
                />
              ))}
            </div>
          </div>
        </section>
      </div>

      <Card
        className={cn(
          "mt-8 flex-row flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-4 ring-0",
          ACCENT_PANEL[site.accent]
        )}
      >
        <div>
          <p className="text-sm font-medium">Keep exploring the network</p>
          <p className="font-mono text-[10px] text-muted-foreground">
            Search or open another project page.
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={onHome}>
          Back to KSE
          <ArrowUpRight />
        </Button>
      </Card>
    </div>
  )
}
