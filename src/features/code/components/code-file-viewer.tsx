import * as React from "react"
import { Eye, Lock, WrapText } from "lucide-react"

import { MarkdownPreview } from "@/components/markdown-preview"
import { Badge } from "@/components/ui/badge"
import { CodeBlockCopyButton } from "@/components/ui/code-block"
import { Toggle } from "@/components/ui/toggle"
import { FileTypeIcon } from "@/features/code/components/file-type-icon"
import { HighlightedCode } from "@/features/code/components/highlighted-code"
import type { WorkspaceFile } from "@/lib/code/workspace"

type CodeFileViewerProps = {
  file: WorkspaceFile
  preview: boolean
  onPreviewChange: (preview: boolean) => void
  wrap: boolean
  onWrapChange: (wrap: boolean) => void
}

function getLanguageLabel(language: WorkspaceFile["language"]) {
  return language === "typescript" ? "TS" : language.toUpperCase()
}

/** Toolbar, read-only code surface or markdown preview, and status footer for one file. */
export function CodeFileViewer({
  file,
  preview,
  onPreviewChange,
  wrap,
  onWrapChange,
}: CodeFileViewerProps) {
  const isMarkdown = file.language === "markdown"
  const showPreview = isMarkdown && preview
  const segments = file.path.split("/")
  const lineCount = file.content.replace(/\n$/, "").split("\n").length

  return (
    <section
      aria-label={`Editor for ${file.path}`}
      className="flex h-full min-h-0 flex-col bg-background"
    >
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border/70 bg-card/40 px-3 py-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <FileTypeIcon language={file.language} />
          {segments.map((segment, index) => (
            <React.Fragment key={`${segment}-${index}`}>
              {index > 0 && (
                <span aria-hidden="true" className="text-muted-foreground/50">
                  /
                </span>
              )}
              <span
                className={
                  index === segments.length - 1
                    ? "truncate font-mono text-xs font-medium text-foreground"
                    : "truncate font-mono text-xs text-muted-foreground"
                }
              >
                {segment}
              </span>
            </React.Fragment>
          ))}
        </div>

        <Badge
          variant="secondary"
          className="h-4 rounded px-1.5 font-mono text-[10px] font-medium tracking-wide uppercase"
        >
          {getLanguageLabel(file.language)}
        </Badge>

        <div className="ms-auto flex items-center gap-1">
          {isMarkdown && (
            <Toggle
              variant="outline"
              size="sm"
              pressed={preview}
              onPressedChange={onPreviewChange}
              aria-label={preview ? "Show markdown source" : "Preview markdown"}
              className="h-7 gap-1.5 border-border/70 px-2 text-xs"
            >
              <Eye aria-hidden="true" />
              Preview
            </Toggle>
          )}
          {!showPreview && (
            <Toggle
              variant="outline"
              size="sm"
              pressed={wrap}
              onPressedChange={onWrapChange}
              aria-label="Wrap lines"
              title="Wrap lines"
              className="h-7 gap-1.5 border-border/70 px-2 text-xs"
            >
              <WrapText aria-hidden="true" />
              Wrap
            </Toggle>
          )}
          <CodeBlockCopyButton
            value={file.content}
            variant="ghost"
            size="icon-xs"
            className="text-muted-foreground"
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-hidden">
        {showPreview ? (
          <div className="h-full overflow-y-auto">
            <MarkdownPreview markdown={file.content} />
          </div>
        ) : (
          <HighlightedCode
            value={file.content}
            language={file.language}
            wrap={wrap}
          />
        )}
      </div>

      <footer className="flex shrink-0 items-center gap-3 border-t border-border/70 bg-card/40 px-3 py-1.5 font-mono text-[10px] text-muted-foreground">
        <span className="truncate">{file.path}</span>
        <span className="ms-auto flex items-center gap-1">
          <Lock aria-hidden="true" className="size-3" />
          Read-only
        </span>
        <span>
          {lineCount} {lineCount === 1 ? "line" : "lines"}
        </span>
        <span className="uppercase">{file.language}</span>
      </footer>
    </section>
  )
}
