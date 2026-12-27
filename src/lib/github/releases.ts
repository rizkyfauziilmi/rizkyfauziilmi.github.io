import { z } from "zod"

import { fetchJson } from "@/lib/http/fetch"

/** Public repository whose GitHub Releases supply the release notes. */
export const GITHUB_REPOSITORY = "rizkyfauziilmi/rizkyfauziilmi.github.io"

/** GitHub Releases API endpoint used by the About page. */
export const GITHUB_RELEASES_URL = `https://api.github.com/repos/${GITHUB_REPOSITORY}/releases?per_page=10`

/** Human-facing GitHub releases page used for the "view all" link. */
export const GITHUB_RELEASES_PAGE_URL = `https://github.com/${GITHUB_REPOSITORY}/releases`

/** In-memory cache lifetime for release payloads. */
export const RELEASE_CACHE_TTL_MS = 5 * 60 * 1000

const GITHUB_API_HEADERS = {
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
}

const releaseSchema = z.object({
  id: z.number(),
  tag_name: z.string().min(1),
  name: z.string().nullable().optional(),
  body: z.string().nullable().optional(),
  published_at: z.string().nullable().optional(),
  html_url: z.string().url(),
  prerelease: z.boolean().default(false),
  draft: z.boolean().default(false),
})

/** Normalized published GitHub release consumed by the About page. */
export type GithubRelease = {
  id: number
  tagName: string
  name: string | null
  body: string
  publishedAt: string | null
  htmlUrl: string
  prerelease: boolean
}

type CacheEntry = {
  releases: GithubRelease[]
  expiresAt: number
}

const releaseCache = new Map<string, CacheEntry>()

function releaseTimestamp(release: GithubRelease): number {
  if (!release.publishedAt) return 0
  const timestamp = Date.parse(release.publishedAt)
  return Number.isNaN(timestamp) ? 0 : timestamp
}

/**
 * Validates and normalizes a GitHub Releases API payload.
 * Drafts and malformed entries are dropped, and results are newest first.
 */
export function parseGithubReleases(payload: unknown): GithubRelease[] {
  const list = z.array(z.unknown()).safeParse(payload)
  if (!list.success) {
    throw new Error("Invalid GitHub releases payload")
  }

  const releases: GithubRelease[] = []
  for (const item of list.data) {
    const parsed = releaseSchema.safeParse(item)
    if (!parsed.success) continue
    const release = parsed.data
    if (release.draft) continue
    releases.push({
      id: release.id,
      tagName: release.tag_name,
      name: release.name ?? null,
      body: release.body ?? "",
      publishedAt: release.published_at ?? null,
      htmlUrl: release.html_url,
      prerelease: release.prerelease,
    })
  }

  return releases.sort(
    (left, right) => releaseTimestamp(right) - releaseTimestamp(left)
  )
}

/** Clears the in-memory release cache (used by tests and explicit resets). */
export function clearGithubReleasesCache() {
  releaseCache.clear()
}

/**
 * Fetches published GitHub releases, reusing a short-lived in-memory cache
 * unless `force` requests a fresh response.
 */
export async function fetchGithubReleases(
  options: { signal?: AbortSignal; force?: boolean } = {}
): Promise<GithubRelease[]> {
  const { signal, force = false } = options
  if (!force) {
    const cached = releaseCache.get(GITHUB_RELEASES_URL)
    if (cached && cached.expiresAt > Date.now()) {
      return cached.releases
    }
  }

  const payload = await fetchJson<unknown>(GITHUB_RELEASES_URL, {
    signal,
    headers: GITHUB_API_HEADERS,
  })
  const releases = parseGithubReleases(payload)
  releaseCache.set(GITHUB_RELEASES_URL, {
    releases,
    expiresAt: Date.now() + RELEASE_CACHE_TTL_MS,
  })
  return releases
}

/**
 * Resolves a link from a release note against its GitHub release page.
 * Preserves in-page anchors and only allows HTTP(S) and mailto URLs.
 */
export function resolveReleaseUrl(url: string, releaseUrl: string): string {
  const value = url.trim()
  if (!value) return ""
  if (value.startsWith("#")) return value
  try {
    const resolved = new URL(value, releaseUrl)
    return ["http:", "https:", "mailto:"].includes(resolved.protocol)
      ? resolved.href
      : ""
  } catch {
    return ""
  }
}
