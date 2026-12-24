import * as React from "react"
import { FileCode2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable"
import { CodeExplorer } from "@/features/code/components/code-explorer"
import { CodeFileViewer } from "@/features/code/components/code-file-viewer"
import { CodeTabStrip } from "@/features/code/components/code-tab-strip"
import type { EditorSession } from "@/lib/code/session"
import { getWorkspaceFile } from "@/lib/code/workspace"

type CodeWorkspaceProps = {
  session: EditorSession
  onOpenFile: (path: string) => void
  onCloseFile: (path: string) => void
  onSelectFile: (path: string) => void
  onToggleFolder: (folder: string) => void
}

/**
 * Minimal IDE layout: resizable file explorer beside open tabs and the active
 * file viewer, with markdown preview and line-wrap controls kept per window.
 */
export function CodeWorkspace({
  session,
  onOpenFile,
  onCloseFile,
  onSelectFile,
  onToggleFolder,
}: CodeWorkspaceProps) {
  const [previewFileId, setPreviewFileId] = React.useState<string | null>(null)
  const [wrap, setWrap] = React.useState(false)

  const activeFile = session.activeFileId
    ? getWorkspaceFile(session.activeFileId)
    : null
  const preview =
    activeFile?.language === "markdown" && previewFileId === activeFile.path

  const handleOpenFile = (path: string) => {
    setPreviewFileId(null)
    onOpenFile(path)
  }

  const handleSelectFile = (path: string) => {
    setPreviewFileId(null)
    onSelectFile(path)
  }

  const handleCloseFile = (path: string) => {
    setPreviewFileId(null)
    onCloseFile(path)
  }

  const handlePreviewChange = (next: boolean) => {
    setPreviewFileId(next && activeFile ? activeFile.path : null)
  }

  return (
    <div className="h-full min-h-0 w-full bg-background text-foreground">
      <ResizablePanelGroup orientation="horizontal" className="h-full min-h-0">
        <ResizablePanel
          defaultSize="26%"
          minSize="18%"
          maxSize="42%"
          className="min-h-0"
        >
          <CodeExplorer
            activeFileId={session.activeFileId}
            expandedFolders={session.expandedFolders}
            openFiles={session.openFiles}
            onOpenFile={handleOpenFile}
            onToggleFolder={onToggleFolder}
          />
        </ResizablePanel>

        <ResizableHandle withHandle />

        <ResizablePanel defaultSize="74%" minSize="40%" className="min-h-0">
          <div className="flex h-full min-h-0 flex-col">
            {session.openFiles.length > 0 && (
              <CodeTabStrip
                activeFileId={session.activeFileId}
                openFiles={session.openFiles}
                onSelectFile={handleSelectFile}
                onCloseFile={handleCloseFile}
              />
            )}
            <div className="min-h-0 flex-1">
              {activeFile ? (
                <CodeFileViewer
                  file={activeFile}
                  preview={preview}
                  onPreviewChange={handlePreviewChange}
                  wrap={wrap}
                  onWrapChange={setWrap}
                />
              ) : (
                <Empty className="h-full border-0">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <FileCode2 aria-hidden="true" />
                    </EmptyMedia>
                    <EmptyTitle>No file open</EmptyTitle>
                    <EmptyDescription>
                      Pick a file from the Explorer to read its contents.
                      Everything here is read-only and shared with the Terminal.
                    </EmptyDescription>
                  </EmptyHeader>
                  <EmptyContent>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenFile("README.md")}
                    >
                      Open README.md
                    </Button>
                  </EmptyContent>
                </Empty>
              )}
            </div>
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  )
}
