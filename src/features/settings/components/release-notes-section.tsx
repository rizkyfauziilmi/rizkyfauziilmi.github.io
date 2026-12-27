import { ExternalLink, RefreshCw, Tag, TriangleAlert } from "lucide-react"

import { MarkdownPreview } from "@/components/markdown-preview"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { SettingsSection } from "@/features/settings/components/settings-section"
import { useGithubReleases } from "@/features/settings/hooks/use-github-releases"
import { useDateFormat } from "@/hooks/use-clock"
import { APP_VERSION } from "@/lib/app-info"
import { formatReleaseDate } from "@/lib/common/date"
import {
  GITHUB_RELEASES_PAGE_URL,
  resolveReleaseUrl,
  type GithubRelease,
} from "@/lib/github/releases"

function isCurrentRelease(tagName: string) {
  return tagName.replace(/^v/i, "") === APP_VERSION
}

function ReleaseNotesSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading release notes"
      className="flex flex-col gap-3"
    >
      {[0, 1, 2].map((item) => (
        <div key={item} className="flex flex-col gap-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-4/5" />
        </div>
      ))}
    </div>
  )
}

function ReleaseList({ releases }: { releases: GithubRelease[] }) {
  const dateFormat = useDateFormat()
  return (
    <div className="flex flex-col gap-3">
      <Accordion
        multiple
        defaultValue={releases.slice(0, 1).map((release) => release.id)}
      >
        {releases.map((release, index) => {
          const date = release.publishedAt
            ? formatReleaseDate(release.publishedAt, dateFormat)
            : ""
          return (
            <AccordionItem key={release.id} value={release.id}>
              <AccordionTrigger>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-xs font-semibold sm:text-sm">
                      {release.tagName}
                    </span>
                    {index === 0 ? <Badge>Latest</Badge> : null}
                    {isCurrentRelease(release.tagName) ? (
                      <Badge variant="secondary">Current</Badge>
                    ) : null}
                    {release.prerelease ? (
                      <Badge variant="outline">Pre-release</Badge>
                    ) : null}
                  </span>
                  {release.name && release.name !== release.tagName ? (
                    <span className="text-xs font-normal text-muted-foreground">
                      {release.name}
                    </span>
                  ) : null}
                  {date ? (
                    <span className="text-xs font-normal text-muted-foreground">
                      {date}
                    </span>
                  ) : null}
                </span>
              </AccordionTrigger>
              <AccordionContent>
                {release.body ? (
                  <div className="mt-1 border-t border-border/70 pt-1 [&_h1]:mt-2 [&_h1]:text-lg [&_h2]:mt-4 [&_h2]:text-base [&_h3]:mt-3 [&_h3]:text-sm [&_ol]:text-xs [&_p]:text-xs [&_ul]:text-xs [&>div]:px-0 [&>div]:py-2">
                    <MarkdownPreview
                      markdown={release.body}
                      resolveUrl={(url) =>
                        resolveReleaseUrl(url, release.htmlUrl)
                      }
                    />
                  </div>
                ) : (
                  <p className="px-0.5 text-xs text-muted-foreground">
                    No release notes were provided.
                  </p>
                )}
                <Button
                  nativeButton={false}
                  variant="link"
                  size="xs"
                  className="mt-1 self-start px-0"
                  render={
                    <a
                      href={release.htmlUrl}
                      target="_blank"
                      rel="noreferrer"
                    />
                  }
                >
                  <ExternalLink aria-hidden="true" />
                  View release on GitHub
                  <span className="sr-only"> (opens in a new tab)</span>
                </Button>
              </AccordionContent>
            </AccordionItem>
          )
        })}
      </Accordion>
      <Button
        nativeButton={false}
        variant="outline"
        size="sm"
        className="self-start"
        render={
          <a href={GITHUB_RELEASES_PAGE_URL} target="_blank" rel="noreferrer" />
        }
      >
        <ExternalLink aria-hidden="true" />
        View all releases on GitHub
        <span className="sr-only"> (opens in a new tab)</span>
      </Button>
    </div>
  )
}

/** About section showing published GitHub release notes. */
export function ReleaseNotesSection() {
  const { state, refresh } = useGithubReleases()
  const loading = state.status === "loading"

  return (
    <SettingsSection
      id="release-notes"
      title="Release notes"
      description="Published releases fetched from the project's GitHub repository. Notes may lag behind this build until a release is published."
      action={
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={refresh}
          disabled={loading}
          aria-label="Refresh release notes"
        >
          {loading ? (
            <Spinner aria-label="Refreshing release notes" />
          ) : (
            <RefreshCw aria-hidden="true" />
          )}
        </Button>
      }
    >
      {state.status === "loading" ? <ReleaseNotesSkeleton /> : null}
      {state.status === "error" ? (
        <Alert variant="destructive">
          <TriangleAlert aria-hidden="true" />
          <AlertTitle>Release notes unavailable</AlertTitle>
          <AlertDescription>{state.message}</AlertDescription>
          <AlertAction>
            <Button type="button" variant="outline" size="xs" onClick={refresh}>
              Retry
            </Button>
          </AlertAction>
        </Alert>
      ) : null}
      {state.status === "empty" ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Tag aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>No releases yet</EmptyTitle>
            <EmptyDescription>
              Published GitHub releases will appear here.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button type="button" variant="outline" size="sm" onClick={refresh}>
              Refresh
            </Button>
          </EmptyContent>
        </Empty>
      ) : null}
      {state.status === "ready" ? (
        <>
          {state.releases.some((release) =>
            isCurrentRelease(release.tagName)
          ) ? null : (
            <p className="text-xs text-muted-foreground">
              No published release matches this build (v{APP_VERSION}) yet.
            </p>
          )}
          <ReleaseList releases={state.releases} />
        </>
      ) : null}
    </SettingsSection>
  )
}
