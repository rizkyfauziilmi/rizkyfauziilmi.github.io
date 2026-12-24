/** Base URL for raw GitHub README requests. */
export const README_ORIGIN = "https://raw.githubusercontent.com"

const ALLOWED_PROTOCOLS = new Set(["http:", "https:", "mailto:"])
const SCHEME_PATTERN = /^[a-z][a-z\d+.-]*:/i

/** Builds the raw README URL for a `owner/repo` pair. */
export function getReadmeUrl(repo: string): string {
  return `${README_ORIGIN}/${repo}/HEAD/README.md`
}

/**
 * Resolves a markdown link against the project's README URL.
 * Keeps in-page anchors, rejects unsafe schemes and credentials, and resolves
 * relative assets/links against the raw repository location.
 */
export function resolveReadmeUrl(url: string, repo: string): string {
  const value = url.trim()
  if (!value) return ""
  if (value.startsWith("#")) return value
  if (SCHEME_PATTERN.test(value)) {
    try {
      const parsed = new URL(value)
      return ALLOWED_PROTOCOLS.has(parsed.protocol) ? parsed.href : ""
    } catch {
      return ""
    }
  }
  try {
    return new URL(value, getReadmeUrl(repo)).href
  } catch {
    return ""
  }
}

/** Converts a heading into a lowercase GitHub-style anchor slug. */
export function slugifyHeading(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, "")
    .replace(/\s/g, "-")
}

/**
 * Fetches and trims a project's README.
 * Returns `null` for non-OK responses, empty files, network failures, or aborts.
 */
export async function fetchProjectReadme(
  repo: string,
  signal?: AbortSignal
): Promise<string | null> {
  try {
    const response = await fetch(getReadmeUrl(repo), { signal })
    if (!response.ok) return null
    const markdown = (await response.text()).trim()
    return markdown || null
  } catch {
    return null
  }
}
