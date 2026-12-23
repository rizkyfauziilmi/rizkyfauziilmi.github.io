import { PROJECT_SITES, SITES, type SiteEntry } from "@/lib/projects"

export const KSE_ORIGIN = "https://www.kse.com"
export const KSE_HOME_URL = KSE_ORIGIN
export const KSE_SEARCH_PATH = "/search"
export const KSE_BLOCKED_PATH = "/blocked"

const KSE_HOSTS = new Set(["kse.com", "www.kse.com"])

const SITE_BY_HOST = new Map(
  SITES.map((site) => [new URL(site.url).hostname.toLowerCase(), site])
)

const SCHEME_PATTERN = /^[a-z][a-z\d+.-]*:/i
const HOST_PATTERN =
  /^(?:localhost|(?:[a-z\d-]+\.)+[a-z]{2,})(?::\d+)?(?:[/?#]|$)/i
const TRAILING_PUNCTUATION = /[!?.,;:]+$/

export type BrowserPage =
  | { kind: "home" }
  | { kind: "search"; query: string }
  | { kind: "site"; site: SiteEntry }
  | { kind: "blocked"; attemptedUrl: string }

export type BrowserTarget = {
  url: string
  page: BrowserPage
}

export type HighlightSegment = {
  text: string
  match: boolean
}

export function normalizeQuery(value: string): string {
  return value.trim().replace(/\s+/g, " ")
}

export function buildSearchUrl(query: string): string {
  const normalized = normalizeQuery(query)
  return normalized
    ? `${KSE_ORIGIN}${KSE_SEARCH_PATH}?q=${encodeURIComponent(normalized)}`
    : `${KSE_ORIGIN}${KSE_SEARCH_PATH}`
}

function buildBlockedTarget(attemptedUrl: string): BrowserTarget {
  const attempted = attemptedUrl.trim()
  return {
    url: `${KSE_ORIGIN}${KSE_BLOCKED_PATH}?url=${encodeURIComponent(attempted)}`,
    page: { kind: "blocked", attemptedUrl: attempted },
  }
}

function searchTarget(query: string): BrowserTarget {
  const normalized = normalizeQuery(query)
  return {
    url: buildSearchUrl(normalized),
    page: { kind: "search", query: normalized },
  }
}

export function resolveBrowserUrl(rawUrl: string): BrowserTarget {
  let parsed: URL
  try {
    parsed = new URL(rawUrl)
  } catch {
    return buildBlockedTarget(rawUrl)
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return buildBlockedTarget(rawUrl)
  }
  if (parsed.username || parsed.password || parsed.port) {
    return buildBlockedTarget(parsed.href)
  }

  parsed.protocol = "https:"
  parsed.hash = ""
  const attempted = parsed.href
  const host = parsed.hostname.toLowerCase()
  const path = parsed.pathname.replace(/\/+$/, "") || "/"

  if (KSE_HOSTS.has(host)) {
    if (path === "/") {
      return { url: KSE_HOME_URL, page: { kind: "home" } }
    }
    if (path === KSE_SEARCH_PATH) {
      const query = normalizeQuery(parsed.searchParams.get("q") ?? "")
      return searchTarget(query)
    }
    if (path === KSE_BLOCKED_PATH) {
      return buildBlockedTarget(parsed.searchParams.get("url") ?? "")
    }
    return buildBlockedTarget(attempted)
  }

  const site = SITE_BY_HOST.get(host)
  if (site && path === "/") {
    return { url: site.url, page: { kind: "site", site } }
  }

  // Only declared hosts and paths exist. Everything else lands on KSE's own blocked page, so the app never loads an outside URL.
  return buildBlockedTarget(attempted)
}

function isUrlLike(value: string): boolean {
  if (SCHEME_PATTERN.test(value)) return true
  return !/\s/.test(value) && HOST_PATTERN.test(value)
}

export function resolveBrowserInput(rawInput: string): BrowserTarget {
  const value = rawInput.trim()
  if (!value) {
    return { url: KSE_HOME_URL, page: { kind: "home" } }
  }
  if (isUrlLike(value)) {
    const candidate = SCHEME_PATTERN.test(value) ? value : `https://${value}`
    return resolveBrowserUrl(candidate)
  }
  return searchTarget(value)
}

export function getPageTitle(page: BrowserPage): string {
  switch (page.kind) {
    case "home":
      return "KSE — Kyra Search Engine"
    case "search":
      return page.query ? `${page.query} — KSE` : "All projects — KSE"
    case "site":
      return page.site.name
    case "blocked":
      return "Blocked — KSE"
  }
}

export function getTabTitle(url: string): string {
  return getPageTitle(resolveBrowserUrl(url).page)
}

export function getSiteAddress(site: SiteEntry): string {
  return site.url.replace(/^https?:\/\//, "")
}

export function isBarrelRollQuery(query: string): boolean {
  return (
    normalizeQuery(query).toLowerCase().replace(TRAILING_PUNCTUATION, "") ===
    "do a barrel roll"
  )
}

type IndexedSite = {
  site: SiteEntry
  order: number
  name: string
  tagline: string
  summary: string
  keywords: string[]
  keywordText: string
  themes: string[]
  themesText: string
  stack: string[]
  stackText: string
  highlights: string
  host: string
  repo: string
}

const SEARCH_INDEX: IndexedSite[] = SITES.map((site, order) => ({
  site,
  order,
  name: site.name.toLowerCase(),
  tagline: site.tagline.toLowerCase(),
  summary: site.summary.toLowerCase(),
  keywords: site.keywords.map((keyword) => keyword.toLowerCase()),
  keywordText: site.keywords.join(" ").toLowerCase(),
  themes: site.themes.map((theme) => theme.toLowerCase()),
  themesText: site.themes.join(" ").toLowerCase(),
  stack: site.stack.map((item) => item.toLowerCase()),
  stackText: site.stack.join(" ").toLowerCase(),
  highlights: site.highlights.join(" ").toLowerCase(),
  host: new URL(site.url).hostname.toLowerCase(),
  repo: (site.repo ?? "").toLowerCase(),
}))

function scoreSite(indexed: IndexedSite, terms: string[]) {
  let matchedTerms = 0
  let score = 0

  for (const term of terms) {
    let termScore = 0

    if (indexed.name === term) termScore += 12
    else if (indexed.name.includes(term)) termScore += 6

    if (indexed.keywords.includes(term)) termScore += 5
    else if (indexed.keywordText.includes(term)) termScore += 2

    if (indexed.tagline.includes(term)) termScore += 3

    if (indexed.themes.includes(term)) termScore += 3
    else if (indexed.themesText.includes(term)) termScore += 1

    if (indexed.stack.includes(term)) termScore += 3
    else if (indexed.stackText.includes(term)) termScore += 1

    if (indexed.highlights.includes(term)) termScore += 2
    if (indexed.summary.includes(term)) termScore += 1
    if (indexed.host.includes(term) || indexed.repo.includes(term)) {
      termScore += 1
    }

    if (termScore > 0) {
      matchedTerms += 1
      score += termScore
    }
  }

  return { matchedTerms, score }
}

export function searchSites(query: string): SiteEntry[] {
  const normalized = normalizeQuery(query).toLowerCase()
  if (!normalized) return [...PROJECT_SITES]
  const terms = normalized.split(" ")

  return SEARCH_INDEX.map((indexed) => {
    const { matchedTerms, score } = scoreSite(indexed, terms)
    const phraseBonus =
      terms.length > 1 &&
      (indexed.name.includes(normalized) ||
        indexed.tagline.includes(normalized) ||
        indexed.keywordText.includes(normalized) ||
        indexed.themesText.includes(normalized) ||
        indexed.summary.includes(normalized) ||
        indexed.highlights.includes(normalized))
        ? 4
        : 0
    return {
      site: indexed.site,
      order: indexed.order,
      matchedTerms,
      score: score + phraseBonus,
    }
  })
    .filter((result) => result.matchedTerms === terms.length)
    .sort(
      (a, b) =>
        b.matchedTerms - a.matchedTerms ||
        b.score - a.score ||
        a.order - b.order
    )
    .map((result) => result.site)
}

export type SiteFilters = {
  themes: string[]
  stacks: string[]
}

export type SiteFilterOptions = {
  themes: string[]
  stacks: string[]
}

export const EMPTY_SITE_FILTERS: SiteFilters = { themes: [], stacks: [] }

function sortedUnique(values: string[]): string[] {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b))
}

export function getFilterOptions(
  sites: SiteEntry[] = PROJECT_SITES
): SiteFilterOptions {
  return {
    themes: sortedUnique(sites.flatMap((site) => site.themes)),
    stacks: sortedUnique(sites.flatMap((site) => site.stack)),
  }
}

export function filterSites(
  sites: SiteEntry[],
  filters: SiteFilters
): SiteEntry[] {
  return sites.filter((site) => {
    const themeMatch =
      filters.themes.length === 0 ||
      filters.themes.some((theme) => site.themes.includes(theme))
    const stackMatch =
      filters.stacks.length === 0 ||
      filters.stacks.some((stack) => site.stack.includes(stack))
    return themeMatch && stackMatch
  })
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

export function highlightTerms(
  text: string,
  query: string
): HighlightSegment[] {
  const terms = [
    ...new Set(normalizeQuery(query).toLowerCase().split(" ").filter(Boolean)),
  ].sort((a, b) => b.length - a.length)

  if (terms.length === 0 || text.length === 0) {
    return [{ text, match: false }]
  }

  const pattern = new RegExp(terms.map(escapeRegExp).join("|"), "gi")
  const segments: HighlightSegment[] = []
  let lastIndex = 0

  for (const match of text.matchAll(pattern)) {
    const start = match.index ?? 0
    if (start > lastIndex) {
      segments.push({ text: text.slice(lastIndex, start), match: false })
    }
    segments.push({ text: match[0], match: true })
    lastIndex = start + match[0].length
  }

  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex), match: false })
  }

  return segments.length > 0 ? segments : [{ text, match: false }]
}
