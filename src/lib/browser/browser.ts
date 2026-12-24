import {
  PROJECT_SITES,
  SITES,
  STACK_SLUGS,
  THEME_SLUGS,
  type SiteEntry,
} from "@/lib/browser/projects"

/** Canonical origin for the simulated KSE browser. */
export const KSE_ORIGIN = "https://www.kse.com"
/** URL of the KSE home page. */
export const KSE_HOME_URL = KSE_ORIGIN
/** Path for KSE search results. */
export const KSE_SEARCH_PATH = "/search"
/** Path for the internal blocked-page route. */
export const KSE_BLOCKED_PATH = "/blocked"

const KSE_HOSTS = new Set(["kse.com", "www.kse.com"])

const SITE_BY_HOST = new Map(
  SITES.map((site) => [new URL(site.url).hostname.toLowerCase(), site])
)

const SCHEME_PATTERN = /^[a-z][a-z\d+.-]*:/i
const HOST_PATTERN =
  /^(?:localhost|(?:[a-z\d-]+\.)+[a-z]{2,})(?::\d+)?(?:[/?#]|$)/i
const TRAILING_PUNCTUATION = /[!?.,;:]+$/

/** Local page view rendered by the KSE browser for a resolved URL. */
export type BrowserPage =
  | { kind: "home" }
  | { kind: "search"; query: string; filters: SiteFilters }
  | { kind: "site"; site: SiteEntry }
  | { kind: "blocked"; attemptedUrl: string }
  | { kind: "not-found"; attemptedUrl: string }

/** A canonical URL paired with the local page it resolves to. */
export type BrowserTarget = {
  url: string
  page: BrowserPage
}

export type HighlightSegment = {
  text: string
  match: boolean
}

/** Trims and collapses internal whitespace in a search query. */
export function normalizeQuery(value: string): string {
  return value.trim().replace(/\s+/g, " ")
}

/** Builds a canonical KSE search URL from a query and filter selection. */
export function buildSearchUrl(
  query: string,
  filters: SiteFilters = EMPTY_SITE_FILTERS
): string {
  const normalized = normalizeQuery(query)
  const canonical = normalizeSiteFilters(filters)
  const params: string[] = []
  if (normalized) {
    params.push(`q=${encodeURIComponent(normalized)}`)
  }
  const themeSlugs = canonical.themes
    .map((theme) => THEME_SLUGS[theme])
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b))
  const stackSlugs = canonical.stacks
    .map((stack) => STACK_SLUGS[stack])
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b))
  // Slugs contain no commas, so comma-separated values stay unambiguous.
  if (themeSlugs.length > 0) {
    params.push(`theme=${themeSlugs.join(",")}`)
  }
  if (stackSlugs.length > 0) {
    params.push(`stack=${stackSlugs.join(",")}`)
  }
  return params.length > 0
    ? `${KSE_ORIGIN}${KSE_SEARCH_PATH}?${params.join("&")}`
    : `${KSE_ORIGIN}${KSE_SEARCH_PATH}`
}

function buildBlockedTarget(attemptedUrl: string): BrowserTarget {
  const attempted = attemptedUrl.trim()
  return {
    url: `${KSE_ORIGIN}${KSE_BLOCKED_PATH}?url=${encodeURIComponent(attempted)}`,
    page: { kind: "blocked", attemptedUrl: attempted },
  }
}

function buildNotFoundTarget(attemptedUrl: string): BrowserTarget {
  return {
    url: attemptedUrl,
    page: { kind: "not-found", attemptedUrl },
  }
}

function isInternalHost(host: string): boolean {
  return KSE_HOSTS.has(host) || SITE_BY_HOST.has(host)
}

/** Prevents recursive `/blocked?url=...` chains from resolving forever. */
const MAX_BLOCKED_NESTING = 5

function searchTarget(
  query: string,
  filters: SiteFilters = EMPTY_SITE_FILTERS
): BrowserTarget {
  const normalized = normalizeQuery(query)
  const canonical = normalizeSiteFilters(filters)
  return {
    url: buildSearchUrl(normalized, canonical),
    page: { kind: "search", query: normalized, filters: canonical },
  }
}

/**
 * Resolves the `url` query param of `/blocked`.
 * Only clean http(s) URLs pointing at declared hosts can escape the blocked page.
 */
function resolveBlockedParam(rawParam: string, depth: number): BrowserTarget {
  const attempted = rawParam.trim()
  if (!attempted) {
    return buildBlockedTarget("")
  }
  if (depth <= MAX_BLOCKED_NESTING) {
    let parsed: URL
    try {
      parsed = new URL(attempted)
    } catch {
      return buildBlockedTarget(attempted)
    }
    if (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      !parsed.username &&
      !parsed.password &&
      !parsed.port
    ) {
      parsed.protocol = "https:"
      parsed.hash = ""
      if (isInternalHost(parsed.hostname.toLowerCase())) {
        return resolveNormalizedUrl(parsed, depth)
      }
    }
  }
  return buildBlockedTarget(attempted)
}

function resolveNormalizedUrl(parsed: URL, depth: number): BrowserTarget {
  const attempted = parsed.href
  const host = parsed.hostname.toLowerCase()
  const path = parsed.pathname.replace(/\/+$/, "") || "/"

  if (KSE_HOSTS.has(host)) {
    if (path === "/") {
      return { url: KSE_HOME_URL, page: { kind: "home" } }
    }
    if (path === KSE_SEARCH_PATH) {
      return searchTarget(
        parsed.searchParams.get("q") ?? "",
        parseSiteFilterParams(parsed.searchParams)
      )
    }
    if (path === KSE_BLOCKED_PATH) {
      return resolveBlockedParam(
        parsed.searchParams.get("url") ?? "",
        depth + 1
      )
    }
    return buildNotFoundTarget(attempted)
  }

  const site = SITE_BY_HOST.get(host)
  if (site) {
    if (path === "/") {
      return { url: site.url, page: { kind: "site", site } }
    }
    return buildNotFoundTarget(attempted)
  }

  // Only declared hosts and paths exist. Outside hosts land on KSE's own blocked page, so the app never loads an outside URL.
  return buildBlockedTarget(attempted)
}

/**
 * Resolves a full URL to a local browser target.
 * Accepts only credential-free, port-free http(s) URLs; unknown hosts are
 * routed to the blocked page and unknown paths to not-found.
 */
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
  return resolveNormalizedUrl(parsed, 0)
}

function isUrlLike(value: string): boolean {
  if (SCHEME_PATTERN.test(value)) return true
  return !/\s/.test(value) && HOST_PATTERN.test(value)
}

/**
 * Routes address-bar input: empty input opens home, URL-like input navigates,
 * and anything else becomes a search query.
 */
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

/** Returns the document/window title for a resolved page. */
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
    case "not-found":
      return "Page not found — KSE"
  }
}

/** Resolves a tab URL and returns its display title. */
export function getTabTitle(url: string): string {
  return getPageTitle(resolveBrowserUrl(url).page)
}

/** Strips the scheme from a site URL for display in the address bar. */
export function getSiteAddress(site: SiteEntry): string {
  return site.url.replace(/^https?:\/\//, "")
}

/** Matches the `do a barrel roll` easter-egg query, ignoring case and trailing punctuation. */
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

/**
 * Searches declared sites by ranked term matching.
 * Every query term must match; exact names/keywords score highest and a
 * phrase bonus rewards multi-word matches. Empty queries list all projects.
 */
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

/** Active multi-select search filters using canonical display labels. */
export type SiteFilters = {
  themes: string[]
  stacks: string[]
}

/** Available filter labels derived from a site list. */
export type SiteFilterOptions = {
  themes: string[]
  stacks: string[]
}

/** Neutral filter state that matches every site. */
export const EMPTY_SITE_FILTERS: SiteFilters = { themes: [], stacks: [] }

function sortedUnique(values: string[]): string[] {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b))
}

const THEME_LOOKUP = new Map(
  sortedUnique(PROJECT_SITES.flatMap((site) => site.themes)).map((value) => [
    value.toLowerCase(),
    value,
  ])
)

const STACK_LOOKUP = new Map(
  sortedUnique(PROJECT_SITES.flatMap((site) => site.stack)).map((value) => [
    value.toLowerCase(),
    value,
  ])
)

function canonicalizeFilterValues(
  values: string[],
  lookup: Map<string, string>
): string[] {
  const canonical = new Set<string>()
  for (const value of values) {
    const key = value.trim().replace(/\s+/g, " ").toLowerCase()
    const match = lookup.get(key)
    if (match) {
      canonical.add(match)
    }
  }
  return [...canonical].sort((a, b) => a.localeCompare(b))
}

/** Trims, case-normalizes, deduplicates, and sorts filters to canonical labels. */
export function normalizeSiteFilters(filters: SiteFilters): SiteFilters {
  return {
    themes: canonicalizeFilterValues(filters.themes, THEME_LOOKUP),
    stacks: canonicalizeFilterValues(filters.stacks, STACK_LOOKUP),
  }
}

const THEME_LABEL_BY_SLUG = new Map(
  Object.entries(THEME_SLUGS).map(([label, slug]) => [slug, label])
)
const STACK_LABEL_BY_SLUG = new Map(
  Object.entries(STACK_SLUGS).map(([label, slug]) => [slug, label])
)

function parseSlugList(
  values: string[],
  labelsBySlug: Map<string, string>
): string[] {
  const labels = new Set<string>()
  for (const value of values) {
    for (const part of value.split(",")) {
      const label = labelsBySlug.get(part.trim().toLowerCase())
      if (label) {
        labels.add(label)
      }
    }
  }
  return [...labels].sort((a, b) => a.localeCompare(b))
}

/** Parses comma-separated `theme` and `stack` slugs from search URL params. */
export function parseSiteFilterParams(params: URLSearchParams): SiteFilters {
  return {
    themes: parseSlugList(params.getAll("theme"), THEME_LABEL_BY_SLUG),
    stacks: parseSlugList(params.getAll("stack"), STACK_LABEL_BY_SLUG),
  }
}

/** Collects sorted unique theme and stack labels for filter menus. */
export function getFilterOptions(
  sites: SiteEntry[] = PROJECT_SITES
): SiteFilterOptions {
  return {
    themes: sortedUnique(sites.flatMap((site) => site.themes)),
    stacks: sortedUnique(sites.flatMap((site) => site.stack)),
  }
}

/** Filters sites with OR logic within each facet and AND logic between facets. */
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

/**
 * Splits text into plain and matched segments for query highlighting.
 * Longer terms are matched first; original casing is preserved.
 */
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
