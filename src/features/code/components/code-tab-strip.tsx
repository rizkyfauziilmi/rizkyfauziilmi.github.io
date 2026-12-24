import * as React from "react"
import { X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Item } from "@/components/ui/item"
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area"
import { FileTypeIcon } from "@/features/code/components/file-type-icon"
import { getWorkspaceFile } from "@/lib/code/workspace"
import { cn } from "@/lib/utils"

type CodeTabStripProps = {
  activeFileId: string | null
  openFiles: string[]
  onSelectFile: (path: string) => void
  onCloseFile: (path: string) => void
}

/** Scrollable strip of open workspace files with select and close controls. */
export function CodeTabStrip({
  activeFileId,
  openFiles,
  onSelectFile,
  onCloseFile,
}: CodeTabStripProps) {
  const activeRef = React.useRef<HTMLButtonElement>(null)

  React.useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest", inline: "nearest" })
  }, [activeFileId])

  return (
    <div className="flex shrink-0 items-center gap-1 border-b border-border/70 bg-inset px-1.5 py-1">
      <ScrollArea className="min-w-0 flex-1">
        <div
          role="tablist"
          aria-label="Open files"
          className="flex items-center gap-1"
        >
          {openFiles.map((path) => {
            const file = getWorkspaceFile(path)
            if (!file) return null
            const active = path === activeFileId

            return (
              <Item
                key={path}
                size="xs"
                className={cn(
                  "group/tab flex h-8 w-auto shrink-0 flex-nowrap items-center gap-0 rounded-lg border p-0 transition-colors",
                  active
                    ? "border-border bg-card text-foreground shadow-sm"
                    : "border-transparent text-muted-foreground hover:bg-tile/70 hover:text-foreground"
                )}
              >
                <Button
                  ref={active ? activeRef : undefined}
                  type="button"
                  variant="ghost"
                  size="auto"
                  role="tab"
                  aria-selected={active}
                  aria-label={path}
                  title={path}
                  onClick={() => onSelectFile(path)}
                  className="h-8 max-w-44 min-w-0 justify-start gap-1.5 rounded-lg px-2 text-xs font-medium hover:bg-transparent"
                >
                  <FileTypeIcon language={file.language} />
                  <span className="min-w-0 truncate">{file.name}</span>
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  shape="circle"
                  aria-label={`Close ${file.name}`}
                  title="Close tab"
                  onClick={() => onCloseFile(path)}
                  className={cn(
                    "mr-0.5 shrink-0 text-muted-foreground transition-opacity",
                    active
                      ? "opacity-100"
                      : "opacity-0 group-focus-within/tab:opacity-100 group-hover/tab:opacity-100"
                  )}
                >
                  <X />
                </Button>
              </Item>
            )
          })}
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>
    </div>
  )
}
