import * as React from "react"
import { FileText, FileWarning } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { ViewerFilePreview } from "@/features/viewer/components/viewer-renderers"
import { findFile } from "@/lib/filesystem/filesystem"
import { useViewerStore } from "@/store/viewer"

type ViewerAppProps = {
  windowId: string
}

/** Viewer window rendering the persisted file for this window, if available. */
export function ViewerApp({ windowId }: ViewerAppProps) {
  const path = useViewerStore((state) => state.sessions[windowId]?.path ?? null)

  React.useEffect(() => {
    useViewerStore.getState().ensureSession(windowId)
  }, [windowId])

  const file = path ? findFile(path) : null
  if (!file) {
    return (
      <Empty className="h-full rounded-none border-0 bg-background">
        <EmptyMedia variant="icon">
          <FileWarning aria-hidden="true" />
        </EmptyMedia>
        <EmptyHeader>
          <EmptyTitle>File unavailable</EmptyTitle>
          <EmptyDescription>
            The requested file is missing, invalid, or no longer available.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <section
      aria-label={`Viewer for ${file.name}`}
      className="flex h-full min-h-0 flex-col bg-background text-foreground"
    >
      <header className="flex shrink-0 items-center gap-2 border-b border-border/70 bg-card/40 px-3 py-2">
        <FileText
          aria-hidden="true"
          className="size-4 shrink-0 text-muted-foreground"
        />
        <span className="truncate font-mono text-xs font-medium">
          {file.name}
        </span>
        <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-muted-foreground">
          {file.path}
        </span>
        <Badge
          variant="secondary"
          className="h-4 rounded px-1.5 font-mono text-[10px] font-medium tracking-wide uppercase"
        >
          {file.format}
        </Badge>
      </header>
      <div className="min-h-0 flex-1 overflow-hidden">
        <ViewerFilePreview file={file} />
      </div>
    </section>
  )
}
