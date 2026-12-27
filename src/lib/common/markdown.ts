import GithubSlugger from "github-slugger"

type HastNode = {
  type: string
  tagName?: string
  value?: string
  properties?: Record<string, unknown>
  children?: HastNode[]
}

/** Converts a heading into a lowercase GitHub-style anchor slug. */
export function slugifyHeading(text: string): string {
  return new GithubSlugger().slug(text.trim())
}

function getNodeText(node: HastNode): string {
  if (node.type === "text") return node.value ?? ""
  return (node.children ?? []).map(getNodeText).join("")
}

function isHeading(node: HastNode): boolean {
  return (
    node.type === "element" &&
    typeof node.tagName === "string" &&
    /^h[1-6]$/.test(node.tagName)
  )
}

/**
 * Rehype plugin that assigns unique GitHub-style ids to headings, matching
 * GitHub's `-1`, `-2` suffixes for duplicate headings. Run after sanitization
 * so generated anchors survive raw HTML cleanup.
 */
export function rehypeHeadingAnchors() {
  return (tree: unknown) => {
    const slugger = new GithubSlugger()
    const visit = (node: HastNode) => {
      if (isHeading(node)) {
        const slug = slugger.slug(getNodeText(node).trim())
        if (slug) node.properties = { ...node.properties, id: slug }
      }
      node.children?.forEach(visit)
    }
    visit(tree as HastNode)
  }
}

/** Decodes the fragment identifier from an in-page anchor href. */
export function decodeHash(href: string): string {
  const raw = href.slice(1)
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}
