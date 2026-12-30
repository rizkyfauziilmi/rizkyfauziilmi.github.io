import type { ComponentType } from "react"

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import type { FileFormat, FsFile } from "@/lib/filesystem/types"

export type ViewerRendererProps = {
  file: FsFile
}

function PreviewUnavailable({ file }: ViewerRendererProps) {
  return (
    <Empty className="h-full rounded-none border-0">
      <EmptyMedia variant="icon">
        <span aria-hidden="true" className="font-mono text-[10px]">
          {file.format.toUpperCase()}
        </span>
      </EmptyMedia>
      <EmptyHeader>
        <EmptyTitle>Preview not available yet</EmptyTitle>
        <EmptyDescription>
          {file.name} is stored read-only and cannot be previewed here yet.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

function isSameOriginAssetUrl(url: string) {
  return url.startsWith("/") && !url.startsWith("//")
}

function PdfRenderer({ file }: ViewerRendererProps) {
  const url =
    file.format === "pdf" && file.content.source === "asset"
      ? file.content.url
      : null
  if (!url || !isSameOriginAssetUrl(url)) {
    return <PreviewUnavailable file={file} />
  }
  return (
    <iframe
      title={file.name}
      src={url}
      className="h-full w-full border-0 bg-muted"
    />
  )
}

const VIEWER_RENDERERS: Partial<
  Record<FileFormat, ComponentType<ViewerRendererProps>>
> = {
  pdf: PdfRenderer,
}

/** Renders a file through its format-specific viewer registry entry. */
export function ViewerFilePreview({ file }: ViewerRendererProps) {
  const Renderer = VIEWER_RENDERERS[file.format] ?? PreviewUnavailable
  return <Renderer file={file} />
}
