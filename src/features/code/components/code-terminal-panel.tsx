import * as React from "react"
import { Columns2, Plus, Rows2, SquareTerminal, X } from "lucide-react"
import { ErrorBoundary } from "react-error-boundary"

import { ErrorFallback } from "@/components/error-fallback"
import { Button } from "@/components/ui/button"
import { Item } from "@/components/ui/item"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable"
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
import { Toggle } from "@/components/ui/toggle"
import {
  codeTerminalSessionId,
  getEditorTerminalLabel,
  resolveEditorTerminalSplitLayout,
  type EditorTerminalSplit,
  type EditorTerminalSplitSizes,
} from "@/lib/code/session"
import { cn } from "@/lib/utils"

const CodeTerminal = React.lazy(() =>
  import("@/features/code/components/code-terminal").then((module) => ({
    default: module.CodeTerminal,
  }))
)

type TerminalPaneProps = {
  windowId: string
  terminalId: string
  focused: boolean
  onClose: () => void
}

function TerminalPane({
  windowId,
  terminalId,
  focused,
  onClose,
}: TerminalPaneProps) {
  return (
    <ErrorBoundary
      resetKeys={[windowId, terminalId]}
      onError={(error, info) => {
        console.error(
          `[code-terminal:${terminalId}] render error`,
          error,
          info.componentStack
        )
      }}
      fallbackRender={({ error, resetErrorBoundary }) => (
        <ErrorFallback
          title="Terminal crashed"
          error={error}
          onRetry={resetErrorBoundary}
          action={{ label: "Close terminal", icon: <X />, onClick: onClose }}
        />
      )}
    >
      <React.Suspense
        fallback={
          <div className="flex h-full items-center justify-center gap-2 font-mono text-xs text-muted-foreground">
            <Spinner aria-hidden="true" className="size-3.5" />
            Loading terminal...
          </div>
        }
      >
        <CodeTerminal
          sessionId={codeTerminalSessionId(windowId, terminalId)}
          label={getEditorTerminalLabel(terminalId)}
          focused={focused}
          onClose={onClose}
        />
      </React.Suspense>
    </ErrorBoundary>
  )
}

type CodeTerminalPanelProps = {
  windowId: string
  focused: boolean
  terminals: string[]
  activeTerminalId: string | null
  splitOrientation: EditorTerminalSplit | null
  splitSizes: EditorTerminalSplitSizes
  onSelectTerminal: (terminalId: string) => void
  onAddTerminal: () => void
  onCloseTerminal: (terminalId: string) => void
  onToggleSplit: (orientation: EditorTerminalSplit) => void
  onSplitSizeChange: (
    orientation: EditorTerminalSplit,
    sizes: Record<string, number>
  ) => void
  onClosePanel: () => void
}

/**
 * Integrated Code terminal panel with terminal tabs, multiple pane sessions,
 * and side-by-side (`horizontal`) or stacked (`vertical`) split layouts.
 */
export function CodeTerminalPanel({
  windowId,
  focused,
  terminals,
  activeTerminalId,
  splitOrientation,
  splitSizes,
  onSelectTerminal,
  onAddTerminal,
  onCloseTerminal,
  onToggleSplit,
  onSplitSizeChange,
  onClosePanel,
}: CodeTerminalPanelProps) {
  const activeId =
    activeTerminalId && terminals.includes(activeTerminalId)
      ? activeTerminalId
      : (terminals[0] ?? null)
  const splitActive =
    splitOrientation !== null && terminals.length >= 2 && activeId !== null

  const splitLayout = React.useMemo(() => {
    if (!splitActive || !splitOrientation) return undefined
    const sizes = resolveEditorTerminalSplitLayout(
      splitSizes,
      splitOrientation,
      terminals
    )
    return Object.fromEntries(
      terminals.map((terminalId) => [
        `code-terminal-${terminalId}`,
        sizes[terminalId] ?? 100 / terminals.length,
      ])
    )
  }, [splitActive, splitOrientation, splitSizes, terminals])

  const renderPane = (terminalId: string) => (
    <div
      className="flex h-full min-h-0 flex-col"
      onPointerDown={() => onSelectTerminal(terminalId)}
    >
      <TerminalPane
        windowId={windowId}
        terminalId={terminalId}
        focused={focused && terminalId === activeId}
        onClose={() => onCloseTerminal(terminalId)}
      />
    </div>
  )

  return (
    <section
      aria-label="Terminal panel"
      className="flex h-full min-h-0 flex-col bg-inset"
    >
      <div className="flex h-8 shrink-0 items-center gap-1 border-b border-border/70 bg-card/40 px-1.5">
        <SquareTerminal
          aria-hidden="true"
          className="mx-1 size-3.5 shrink-0 text-muted-foreground"
        />
        <ScrollArea className="min-w-0 flex-1">
          <div
            role="tablist"
            aria-label="Terminal sessions"
            className="flex items-center gap-1"
          >
            {terminals.map((terminalId) => {
              const label = getEditorTerminalLabel(terminalId)
              const active = terminalId === activeId

              return (
                <Item
                  key={terminalId}
                  size="xs"
                  className={cn(
                    "group/terminal-tab flex h-7 w-auto shrink-0 flex-nowrap items-center gap-0 rounded-md border p-0 transition-colors",
                    active
                      ? "border-border bg-card text-foreground shadow-sm"
                      : "border-transparent text-muted-foreground hover:bg-tile/70 hover:text-foreground"
                  )}
                >
                  <Button
                    type="button"
                    variant="ghost"
                    size="auto"
                    role="tab"
                    aria-selected={active}
                    aria-label={label}
                    title={label}
                    onClick={() => onSelectTerminal(terminalId)}
                    className="h-7 max-w-40 min-w-0 justify-start gap-1.5 rounded-md px-2 text-[11px] font-medium hover:bg-transparent"
                  >
                    <SquareTerminal aria-hidden="true" className="size-3" />
                    <span className="min-w-0 truncate">{label}</span>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    shape="circle"
                    aria-label={`Close ${label}`}
                    title="Close terminal"
                    onClick={() => onCloseTerminal(terminalId)}
                    className={cn(
                      "mr-0.5 shrink-0 text-muted-foreground transition-opacity",
                      active
                        ? "opacity-100"
                        : "opacity-0 group-focus-within/terminal-tab:opacity-100 group-hover/terminal-tab:opacity-100"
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

        <div className="flex shrink-0 items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            shape="circle"
            aria-label="New terminal"
            title="New terminal"
            onClick={onAddTerminal}
            className="text-muted-foreground"
          >
            <Plus />
          </Button>
          <Toggle
            size="sm"
            pressed={splitActive && splitOrientation === "horizontal"}
            onPressedChange={() => onToggleSplit("horizontal")}
            aria-label="Split terminals horizontally"
            title="Split terminals side by side"
            className="size-7 min-w-7 rounded-md px-0 text-muted-foreground"
          >
            <Columns2 aria-hidden="true" />
          </Toggle>
          <Toggle
            size="sm"
            pressed={splitActive && splitOrientation === "vertical"}
            onPressedChange={() => onToggleSplit("vertical")}
            aria-label="Split terminals vertically"
            title="Split terminals stacked"
            className="size-7 min-w-7 rounded-md px-0 text-muted-foreground"
          >
            <Rows2 aria-hidden="true" />
          </Toggle>
          <Separator orientation="vertical" className="mx-0.5" />
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            shape="circle"
            aria-label="Close terminal panel"
            title="Close terminal panel"
            onClick={onClosePanel}
            className="text-muted-foreground"
          >
            <X />
          </Button>
        </div>
      </div>

      <div className="min-h-0 flex-1">
        {splitActive ? (
          <ResizablePanelGroup
            key={`${splitOrientation}:${terminals.join(",")}`}
            orientation={splitOrientation}
            defaultLayout={splitLayout}
            onLayoutChanged={(layout, meta) => {
              if (!meta.isUserInteraction || !splitOrientation) return
              const requested = meta.requestedLayout ?? layout
              const sizes: Record<string, number> = {}
              for (const terminalId of terminals) {
                const size = requested[`code-terminal-${terminalId}`]
                if (typeof size === "number") sizes[terminalId] = size
              }
              if (Object.keys(sizes).length > 0) {
                onSplitSizeChange(splitOrientation, sizes)
              }
            }}
            className="h-full min-h-0"
          >
            {terminals.map((terminalId, index) => (
              <React.Fragment key={terminalId}>
                {index > 0 && <ResizableHandle withHandle />}
                <ResizablePanel
                  id={`code-terminal-${terminalId}`}
                  defaultSize={`${
                    splitLayout?.[`code-terminal-${terminalId}`] ??
                    100 / terminals.length
                  }%`}
                  minSize="10%"
                  className="min-h-0"
                >
                  {renderPane(terminalId)}
                </ResizablePanel>
              </React.Fragment>
            ))}
          </ResizablePanelGroup>
        ) : activeId ? (
          renderPane(activeId)
        ) : null}
      </div>
    </section>
  )
}
