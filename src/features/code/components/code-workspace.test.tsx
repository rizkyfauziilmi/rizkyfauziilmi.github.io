// @vitest-environment jsdom
import type * as React from "react"
import { act, fireEvent, render, screen, within } from "@testing-library/react"

import { CodeWorkspace } from "@/features/code/components/code-workspace"
import {
  createInitialEditorSession,
  type EditorSession,
} from "@/lib/code/session"

type Layout = Record<string, number>

type ResizableGroupProps = {
  children?: React.ReactNode
  defaultLayout?: Layout
  orientation?: string
  onLayoutChanged?: (
    layout: Layout,
    meta: {
      requestedLayout?: Layout
      isUserInteraction?: boolean
    }
  ) => void
}

vi.mock("@/lib/code/workspace", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/code/workspace")>()
  return {
    ...actual,
    getWorkspaceFile: (path: string) =>
      path === "single-line.txt"
        ? {
            path: "single-line.txt",
            name: "single-line.txt",
            language: "markdown" as const,
            content: "only line",
          }
        : actual.getWorkspaceFile(path),
  }
})

vi.mock("@/features/code/components/code-terminal", () => ({
  CodeTerminal: ({
    sessionId,
    label,
    focused,
    onClose,
  }: {
    sessionId: string
    label: string
    focused: boolean
    onClose: () => void
  }) => (
    <div
      data-testid={`code-terminal-${sessionId}`}
      data-label={label}
      data-focused={String(focused)}
    >
      <button type="button" onClick={onClose}>
        Exit {label}
      </button>
    </div>
  ),
}))

vi.mock("@/components/ui/resizable", () => ({
  ResizablePanelGroup: ({
    children,
    defaultLayout,
    orientation,
    onLayoutChanged,
  }: ResizableGroupProps) => {
    const layout = defaultLayout ?? {}
    const key = `${orientation ?? "horizontal"}-${Object.keys(layout).join("-")}`
    return (
      <div data-slot="resizable-panel-group" data-testid={`group-${key}`}>
        <button
          type="button"
          data-testid={`fallback-${key}`}
          onClick={() => onLayoutChanged?.(layout, { isUserInteraction: true })}
        />
        <button
          type="button"
          data-testid={`requested-${key}`}
          onClick={() =>
            onLayoutChanged?.(layout, {
              requestedLayout: Object.fromEntries(
                Object.entries(layout).map(([id, size]) => [id, size + 1])
              ),
              isUserInteraction: true,
            })
          }
        />
        <button
          type="button"
          data-testid={`empty-${key}`}
          onClick={() =>
            onLayoutChanged?.(
              {},
              {
                requestedLayout: {},
                isUserInteraction: true,
              }
            )
          }
        />
        <button
          type="button"
          data-testid={`passive-${key}`}
          onClick={() =>
            onLayoutChanged?.(layout, { isUserInteraction: false })
          }
        />
        {children}
      </div>
    )
  },
  ResizablePanel: ({ children }: { children?: React.ReactNode }) => (
    <div data-slot="resizable-panel">{children}</div>
  ),
  ResizableHandle: () => <div data-slot="resizable-handle" />,
}))

async function renderWorkspace(
  session: EditorSession,
  options: { focused?: boolean } = {}
) {
  const props = {
    windowId: "window-1",
    focused: options.focused ?? false,
    session,
    onOpenFile: vi.fn(),
    onCloseFile: vi.fn(),
    onSelectFile: vi.fn(),
    onToggleFolder: vi.fn(),
    onTerminalOpenChange: vi.fn(),
    onAddTerminal: vi.fn(),
    onSelectTerminal: vi.fn(),
    onCloseTerminal: vi.fn(),
    onToggleTerminalSplit: vi.fn(),
    onTerminalSplitSizeChange: vi.fn(),
    onPanelSizeChange: vi.fn(),
  }
  const result = render(<CodeWorkspace {...props} />)
  await act(async () => {})
  return { ...result, props }
}

describe("CodeWorkspace", () => {
  it("toggles the terminal with Ctrl+Backquote only while focused", async () => {
    const { props, rerender } = await renderWorkspace(
      createInitialEditorSession(),
      {
        focused: false,
      }
    )

    fireEvent.keyDown(window, { code: "Backquote", ctrlKey: true })
    expect(props.onTerminalOpenChange).not.toHaveBeenCalled()

    rerender(<CodeWorkspace {...props} focused />)
    fireEvent.keyDown(window, {
      code: "Backquote",
      ctrlKey: true,
    })
    expect(props.onTerminalOpenChange).toHaveBeenCalledWith(true)

    fireEvent.keyDown(window, {
      code: "Backquote",
      ctrlKey: true,
      repeat: true,
    })
    fireEvent.keyDown(window, {
      code: "Backquote",
      ctrlKey: true,
      metaKey: true,
    })
    fireEvent.keyDown(window, {
      code: "Backquote",
      ctrlKey: true,
      altKey: true,
    })
    fireEvent.keyDown(window, {
      code: "Backquote",
      ctrlKey: true,
      shiftKey: true,
    })
    fireEvent.keyDown(window, { code: "Backquote" })
    fireEvent.keyDown(window, { code: "KeyK", ctrlKey: true })
    expect(props.onTerminalOpenChange).toHaveBeenCalledTimes(1)

    await act(async () => {
      rerender(
        <CodeWorkspace
          {...props}
          focused
          session={{ ...createInitialEditorSession(), terminalOpen: true }}
        />
      )
    })
    fireEvent.keyDown(window, { code: "Backquote", ctrlKey: true })
    expect(props.onTerminalOpenChange).toHaveBeenLastCalledWith(false)
  })

  it("renders terminal split panes with existing and fallback sizes", async () => {
    const { props, rerender } = await renderWorkspace(
      {
        ...createInitialEditorSession(),
        terminalOpen: true,
        terminals: ["terminal-1", "terminal-2", "terminal-3"],
        activeTerminalId: "missing",
        nextTerminalNumber: 4,
        terminalSplit: "horizontal",
        terminalSplitSizes: {
          horizontal: { "terminal-1": 50, "terminal-2": 50 },
          vertical: {},
        },
      },
      { focused: true }
    )

    expect(
      screen.getByRole("button", { name: "Split terminals horizontally" })
    ).toHaveAttribute("aria-pressed", "true")
    await screen.findByRole("button", { name: "Exit Terminal 1" })
    expect(screen.getByTestId("code-terminal-window-1")).toHaveAttribute(
      "data-focused",
      "true"
    )
    expect(
      screen.getByTestId("code-terminal-window-1:terminal-2")
    ).toHaveAttribute("data-focused", "false")
    expect(
      screen.getByTestId("code-terminal-window-1:terminal-3")
    ).toBeInTheDocument()

    const group = screen.getByTestId(/^fallback-horizontal-code-terminal-/)
    fireEvent.click(group)
    expect(props.onTerminalSplitSizeChange).toHaveBeenCalledWith(
      "horizontal",
      expect.any(Object)
    )
    const sizes = props.onTerminalSplitSizeChange.mock.calls.at(-1)?.[1]
    expect(Object.keys(sizes)).toHaveLength(3)
    expect(
      Object.values(sizes as Record<string, number>).reduce(
        (sum, size) => sum + size,
        0
      )
    ).toBeCloseTo(100, 1)

    rerender(
      <CodeWorkspace
        {...props}
        session={{
          ...createInitialEditorSession(),
          terminalOpen: true,
          terminals: ["terminal-1", "terminal-3"],
          activeTerminalId: "terminal-3",
          nextTerminalNumber: 4,
          terminalSplit: "vertical",
        }}
      />
    )
    await screen.findByRole("button", { name: "Exit Terminal 3" })
    expect(
      screen.getByTestId("code-terminal-window-1:terminal-3")
    ).toHaveAttribute("data-focused", "true")
    expect(screen.getByTestId("code-terminal-window-1")).toHaveAttribute(
      "data-focused",
      "false"
    )
  })

  it("wires terminal controls and closes the panel", async () => {
    const { props } = await renderWorkspace({
      ...createInitialEditorSession(),
      terminalOpen: true,
      terminals: ["terminal-1", "terminal-2"],
      activeTerminalId: "terminal-1",
      nextTerminalNumber: 3,
    })

    await screen.findByRole("button", { name: "Exit Terminal 1" })

    fireEvent.click(screen.getByRole("tab", { name: "Terminal 2" }))
    expect(props.onSelectTerminal).toHaveBeenCalledWith("terminal-2")

    fireEvent.click(screen.getByRole("button", { name: "New terminal" }))
    expect(props.onAddTerminal).toHaveBeenCalled()

    fireEvent.click(screen.getByRole("button", { name: "Close Terminal 1" }))
    expect(props.onCloseTerminal).toHaveBeenCalledWith("terminal-1")

    fireEvent.click(
      screen.getByRole("button", { name: "Split terminals horizontally" })
    )
    expect(props.onToggleTerminalSplit).toHaveBeenCalledWith("horizontal")

    fireEvent.click(
      screen.getByRole("button", { name: "Split terminals vertically" })
    )
    expect(props.onToggleTerminalSplit).toHaveBeenCalledWith("vertical")

    fireEvent.click(
      screen.getByRole("button", { name: "Close terminal panel" })
    )
    expect(props.onTerminalOpenChange).toHaveBeenCalledWith(false)

    fireEvent.click(screen.getByRole("button", { name: "Toggle terminal" }))
    expect(props.onTerminalOpenChange.mock.calls.at(-1)?.[0]).toBe(false)

    fireEvent.click(screen.getByRole("button", { name: "Exit Terminal 1" }))
    expect(props.onCloseTerminal).toHaveBeenCalledWith("terminal-1")
  })

  it("resets markdown preview on file actions and toggles wrap locally", async () => {
    const { props, rerender } = await renderWorkspace({
      ...createInitialEditorSession(),
      openFiles: ["README.md", "profile.ts"],
      activeFileId: "README.md",
      expandedFolders: ["skills"],
    })

    expect(
      screen.getByRole("heading", { level: 1, name: "Rizky Fauzi Ilmi" })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Wrap lines" })
    ).not.toBeInTheDocument()

    fireEvent.click(
      screen.getByRole("button", { name: "Show markdown source" })
    )
    expect(
      screen.queryByRole("heading", { level: 1, name: "Rizky Fauzi Ilmi" })
    ).not.toBeInTheDocument()
    const wrap = screen.getByRole("button", { name: "Wrap lines" })
    fireEvent.click(wrap)
    expect(wrap).toHaveAttribute("aria-pressed", "true")

    fireEvent.click(screen.getByRole("button", { name: "Preview markdown" }))
    fireEvent.click(screen.getByRole("tab", { name: "profile.ts" }))
    expect(props.onSelectFile).toHaveBeenCalledWith("profile.ts")
    expect(
      screen.queryByRole("heading", { level: 1, name: "Rizky Fauzi Ilmi" })
    ).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Preview markdown" }))
    fireEvent.click(screen.getByRole("button", { name: "Close README.md" }))
    expect(props.onCloseFile).toHaveBeenCalledWith("README.md")
    expect(
      screen.queryByRole("heading", { level: 1, name: "Rizky Fauzi Ilmi" })
    ).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Preview markdown" }))
    fireEvent.click(
      within(screen.getByLabelText("Explorer")).getByTitle("profile.ts")
    )
    expect(props.onOpenFile).toHaveBeenCalledWith("profile.ts")
    expect(
      screen.queryByRole("heading", { level: 1, name: "Rizky Fauzi Ilmi" })
    ).not.toBeInTheDocument()

    fireEvent.click(screen.getByText("skills"))
    expect(props.onToggleFolder).toHaveBeenCalledWith("skills")

    rerender(
      <CodeWorkspace
        {...props}
        session={{ ...props.session, openFiles: [], activeFileId: null }}
      />
    )
    fireEvent.click(screen.getByRole("button", { name: "Open README.md" }))
    expect(props.onOpenFile).toHaveBeenLastCalledWith("README.md")
  })

  it("uses singular line counts for single-line files", async () => {
    await renderWorkspace({
      ...createInitialEditorSession(),
      openFiles: ["single-line.txt"],
      activeFileId: "single-line.txt",
    })

    expect(screen.getByText("1 line")).toBeInTheDocument()
  })

  it("persists resizable panel changes for explorer and terminal panels", async () => {
    const { props, rerender } = await renderWorkspace(
      createInitialEditorSession()
    )

    const outer = "horizontal-code-explorer-code-main"
    fireEvent.click(screen.getByTestId(`fallback-${outer}`))
    expect(props.onPanelSizeChange).toHaveBeenLastCalledWith("explorer", 26)

    fireEvent.click(screen.getByTestId(`requested-${outer}`))
    expect(props.onPanelSizeChange).toHaveBeenLastCalledWith("explorer", 27)

    const callsAfterExplorer = props.onPanelSizeChange.mock.calls.length
    fireEvent.click(screen.getByTestId(`empty-${outer}`))
    expect(props.onPanelSizeChange).toHaveBeenCalledTimes(callsAfterExplorer)

    const inner = "vertical-code-editor-code-terminal"
    fireEvent.click(screen.getByTestId(`fallback-${inner}`))
    expect(props.onPanelSizeChange).toHaveBeenCalledTimes(callsAfterExplorer)

    await act(async () => {
      rerender(
        <CodeWorkspace
          {...props}
          session={{ ...createInitialEditorSession(), terminalOpen: true }}
        />
      )
    })
    fireEvent.click(screen.getByTestId(`fallback-${inner}`))
    expect(props.onPanelSizeChange).toHaveBeenLastCalledWith("terminal", 28)

    fireEvent.click(screen.getByTestId(`requested-${inner}`))
    expect(props.onPanelSizeChange).toHaveBeenLastCalledWith("terminal", 29)

    const callsAfterTerminal = props.onPanelSizeChange.mock.calls.length
    fireEvent.click(screen.getByTestId(`empty-${inner}`))
    expect(props.onPanelSizeChange).toHaveBeenCalledTimes(callsAfterTerminal)
  })
})
