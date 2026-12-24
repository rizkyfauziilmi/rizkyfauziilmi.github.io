export const README_ORIGIN = "https://raw.githubusercontent.com"

const ALLOWED_PROTOCOLS = new Set(["http:", "https:", "mailto:"])
const SCHEME_PATTERN = /^[a-z][a-z\d+.-]*:/i

export function getReadmeUrl(repo: string): string {
  return `${README_ORIGIN}/${repo}/HEAD/README.md`
}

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

export function slugifyHeading(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, "")
    .replace(/\s/g, "-")
}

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
