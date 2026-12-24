import { MarkdownPreview } from "@/components/markdown-preview"
import { README_ORIGIN, resolveReadmeUrl } from "@/features/browser/lib/readme"
import type { SiteEntry } from "@/lib/browser/projects"

type ProjectReadmeProps = {
  site: SiteEntry
  markdown: string
  onNavigate: (url: string) => void
}

/**
 * Renders a project README through the shared Markdown preview, resolving
 * relative URLs against its repository and routing links through `onNavigate`.
 */
export function ProjectReadme({
  site,
  markdown,
  onNavigate,
}: ProjectReadmeProps) {
  const repo = site.repo ?? ""
  const assetPrefix = repo ? `${README_ORIGIN}/${repo}/` : undefined

  return (
    <MarkdownPreview
      markdown={markdown}
      onNavigate={onNavigate}
      resolveUrl={(url) => resolveReadmeUrl(url, repo)}
      assetPrefix={assetPrefix}
    />
  )
}
