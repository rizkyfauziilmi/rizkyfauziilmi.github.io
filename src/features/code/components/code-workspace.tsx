import * as React from "react"
import { FileCode2, Lock, SquareTerminal, X } from "lucide-react"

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
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
import { Toggle } from "@/components/ui/toggle"
import { CodeExplorer } from "@/features/code/components/code-explorer"
import { CodeFileViewer } from "@/features/code/components/code-file-viewer"
import { CodeTabStrip } from "@/features/code/components/code-tab-strip"
import {
  EDITOR_PANEL_LIMITS,
  type EditorPanel,
  type EditorSession,
} from "@/lib/code/session"
import { getWorkspaceFile } from "@/lib/code/workspace"

const CodeTerminal = React.lazy(() =>
  import("@/features/code/components/code-terminal").then((module) => ({
    default: module.CodeTerminal,
  }))
)

const EXPLORER_PANEL_ID = "code-explorer"
const MAIN_PANEL_ID = "code-main"
const EDITOR_PANEL_ID = "code-editor"
const TERMINAL_PANEL_ID = "code-terminal"
const EXPLORER_LIMITS = EDITOR_PANEL_LIMITS.explorer
const TERMINAL_LIMITS = EDITOR_PANEL_LIMITS.terminal

type CodeWorkspaceProps = {
  windowId: string
  focused: boolean
  session: EditorSession
  onOpenFile: (path: string) => void
  onCloseFile: (path: string) => void
  onSelectFile: (path: string) => void
  onToggleFolder: (folder: string) => void
  onTerminalOpenChange: (open: boolean) => void
  onPanelSizeChange: (panel: EditorPanel, size: number) => void
}

/**
 * Minimal IDE layout: resizable file explorer beside open tabs and the active
 * file viewer, with a lazy terminal panel below the editor, markdown preview,
 * line-wrap controls, and a status bar toggle kept per window. Open state and
 * panel sizes come from the persisted session so minimizing does not reset
 * them.
 */
export function CodeWorkspace({
  windowId,
  focused,
  session,
  onOpenFile,
  onCloseFile,
  onSelectFile,
  onToggleFolder,
  onTerminalOpenChange,
  onPanelSizeChange,
}: CodeWorkspaceProps) {
  const [previewFileId, setPreviewFileId] = React.useState<string | null>(null)
  const [wrap, setWrap] = React.useState(false)
  const terminalOpen = session.terminalOpen

  const mainLayout = React.useMemo(
    () => ({
      [EXPLORER_PANEL_ID]: session.explorerSize,
      [MAIN_PANEL_ID]: 100 - session.explorerSize,
    }),
    [session.explorerSize]
  )

  const splitLayout = React.useMemo(
    () => ({
      [EDITOR_PANEL_ID]: 100 - session.terminalSize,
      [TERMINAL_PANEL_ID]: session.terminalSize,
    }),
    [session.terminalSize]
  )

  React.useEffect(() => {
    if (!focused) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        !event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.shiftKey ||
        event.code !== "Backquote"
      ) {
        return
      }
      event.preventDefault()
      if (!event.repeat) {
        onTerminalOpenChange(!terminalOpen)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [focused, onTerminalOpenChange, terminalOpen])

  const activeFile = session.activeFileId
    ? getWorkspaceFile(session.activeFileId)
    : null
  const activeLineCount = activeFile
    ? activeFile.content.replace(/\n$/, "").split("\n").length
    : 0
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
    <div className="flex h-full min-h-0 w-full flex-col bg-background text-foreground">
      <ResizablePanelGroup
        orientation="horizontal"
        defaultLayout={mainLayout}
        onLayoutChanged={(layout, meta) => {
          const size = (meta.requestedLayout ?? layout)[EXPLORER_PANEL_ID]
          if (typeof size === "number") onPanelSizeChange("explorer", size)
        }}
        className="min-h-0 flex-1"
      >
        <ResizablePanel
          id={EXPLORER_PANEL_ID}
          defaultSize={`${EXPLORER_LIMITS.default}%`}
          minSize={`${EXPLORER_LIMITS.min}%`}
          maxSize={`${EXPLORER_LIMITS.max}%`}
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

        <ResizablePanel
          id={MAIN_PANEL_ID}
          defaultSize={`${100 - EXPLORER_LIMITS.default}%`}
          minSize="40%"
          className="min-h-0"
        >
          <ResizablePanelGroup
            orientation="vertical"
            defaultLayout={splitLayout}
            onLayoutChanged={(layout, meta) => {
              if (!terminalOpen) return
              const size = (meta.requestedLayout ?? layout)[TERMINAL_PANEL_ID]
              if (typeof size === "number") onPanelSizeChange("terminal", size)
            }}
            className="h-full min-h-0"
          >
            <ResizablePanel
              id={EDITOR_PANEL_ID}
              defaultSize={`${100 - TERMINAL_LIMITS.default}%`}
              minSize="30%"
              className="min-h-0"
            >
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
                          Everything here is read-only and shared with the
                          Terminal.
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

            {terminalOpen && (
              <>
                <ResizableHandle withHandle />
                <ResizablePanel
                  id={TERMINAL_PANEL_ID}
                  defaultSize={`${TERMINAL_LIMITS.default}%`}
                  minSize={`${TERMINAL_LIMITS.min}%`}
                  maxSize={`${TERMINAL_LIMITS.max}%`}
                  className="min-h-0"
                >
                  <section
                    aria-label="Terminal panel"
                    className="flex h-full min-h-0 flex-col bg-inset"
                  >
                    <div className="flex h-8 shrink-0 items-center gap-2 border-b border-border/70 bg-card/40 px-3">
                      <SquareTerminal
                        aria-hidden="true"
                        className="size-3.5 text-muted-foreground"
                      />
                      <span className="font-mono text-[10px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
                        Terminal
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        shape="circle"
                        aria-label="Close terminal"
                        title="Close terminal"
                        onClick={() => onTerminalOpenChange(false)}
                        className="ms-auto text-muted-foreground"
                      >
                        <X />
                      </Button>
                    </div>
                    <div className="min-h-0 flex-1">
                      <React.Suspense
                        fallback={
                          <div className="flex h-full items-center justify-center gap-2 font-mono text-xs text-muted-foreground">
                            <Spinner aria-hidden="true" className="size-3.5" />
                            Loading terminal...
                          </div>
                        }
                      >
                        <CodeTerminal
                          windowId={windowId}
                          focused={focused && terminalOpen}
                          onClose={() => onTerminalOpenChange(false)}
                        />
                      </React.Suspense>
                    </div>
                  </section>
                </ResizablePanel>
              </>
            )}
          </ResizablePanelGroup>
        </ResizablePanel>
      </ResizablePanelGroup>

      <div className="flex h-7 shrink-0 items-center gap-2 border-t border-border/70 bg-card/40 px-2 font-mono text-[10px] text-muted-foreground">
        <Toggle
          variant="outline"
          size="sm"
          pressed={terminalOpen}
          onPressedChange={onTerminalOpenChange}
          aria-label="Toggle terminal"
          aria-keyshortcuts="Control+Backquote"
          title="Toggle terminal (Ctrl+`)"
          className="h-6 shrink-0 gap-1.5 rounded-md border-border/70 px-2 text-[11px]"
        >
          <SquareTerminal aria-hidden="true" />
          Terminal
        </Toggle>
        {activeFile && (
          <>
            <Separator orientation="vertical" className="mx-0.5 h-4" />
            <span className="min-w-0 truncate text-foreground/80">
              {activeFile.path}
            </span>
            <span className="ms-auto flex shrink-0 items-center gap-1">
              <Lock aria-hidden="true" className="size-3" />
              Read-only
            </span>
            <span className="shrink-0">
              {activeLineCount} {activeLineCount === 1 ? "line" : "lines"}
            </span>
            <span className="shrink-0 uppercase">{activeFile.language}</span>
          </>
        )}
      </div>
    </div>
  )
}
