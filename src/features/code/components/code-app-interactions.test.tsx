// @vitest-environment jsdom
import type * as React from "react"
import { act, fireEvent, render, screen } from "@testing-library/react"

import { CodeApp } from "@/features/code/components/code-app"
import { USER } from "@/lib/session/profile"
import { useEditorStore } from "@/store/editor"
import { useTerminalStore } from "@/store/terminal"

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
      <div data-testid={`group-${key}`}>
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
        {children}
      </div>
    )
  },
  ResizablePanel: ({ children }: { children?: React.ReactNode }) => (
    <div>{children}</div>
  ),
  ResizableHandle: () => <div data-slot="resizable-handle" />,
}))

function editorSession() {
  const session = useEditorStore.getState().sessions["window-1"]
  if (!session) throw new Error("editor session not initialized")
  return session
}

describe("CodeApp interactions", () => {
  it("connects explorer, tabs, and terminal controls to the editor store", async () => {
    render(<CodeApp windowId="window-1" focused />)
    await act(async () => {})

    fireEvent.keyDown(window, { code: "Backquote", ctrlKey: true })
    expect(editorSession().terminalOpen).toBe(true)

    fireEvent.click(screen.getByTitle("profile.ts"))
    expect(editorSession()).toMatchObject({
      activeFileId: "profile.ts",
      openFiles: ["README.md", "skills/frontend.json", "profile.ts"],
    })

    fireEvent.click(screen.getByText("skills"))
    expect(editorSession().expandedFolders).toEqual([])
    fireEvent.click(screen.getByText("skills"))
    expect(editorSession().expandedFolders).toEqual(["skills"])

    fireEvent.click(screen.getByRole("tab", { name: "README.md" }))
    expect(editorSession().activeFileId).toBe("README.md")

    fireEvent.click(screen.getByRole("button", { name: "Close README.md" }))
    expect(editorSession().openFiles).toEqual([
      "skills/frontend.json",
      "profile.ts",
    ])

    await screen.findByRole("button", { name: "Exit Terminal 1" })
    fireEvent.click(screen.getByRole("button", { name: "New terminal" }))
    expect(editorSession()).toMatchObject({
      terminals: ["terminal-1", "terminal-2"],
      activeTerminalId: "terminal-2",
      nextTerminalNumber: 3,
    })

    await screen.findByRole("button", { name: "Exit Terminal 2" })
    fireEvent.click(screen.getByRole("button", { name: "New terminal" }))
    expect(editorSession().terminals).toEqual([
      "terminal-1",
      "terminal-2",
      "terminal-3",
    ])

    fireEvent.click(screen.getByRole("tab", { name: "Terminal 2" }))
    expect(editorSession().activeTerminalId).toBe("terminal-2")

    useTerminalStore.getState().ensureSession("window-1", USER.username)
    useTerminalStore
      .getState()
      .ensureSession("window-1:terminal-1", USER.username)
    useTerminalStore
      .getState()
      .ensureSession("window-1:terminal-2", USER.username)

    fireEvent.click(screen.getByRole("button", { name: "Close Terminal 2" }))
    expect(editorSession().terminals).toEqual(["terminal-1", "terminal-3"])
    expect(useTerminalStore.getState().sessions["window-1"]).toBeDefined()
    expect(
      useTerminalStore.getState().sessions["window-1:terminal-2"]
    ).toBeUndefined()

    fireEvent.click(
      screen.getByRole("button", { name: "Split terminals horizontally" })
    )
    expect(editorSession().terminalSplit).toBe("horizontal")

    fireEvent.click(
      screen.getByRole("button", { name: "Split terminals horizontally" })
    )
    expect(editorSession().terminalSplit).toBeNull()

    fireEvent.click(
      screen.getByRole("button", { name: "Split terminals horizontally" })
    )
    const splitGroup = screen.getByTestId(/^fallback-horizontal-code-terminal-/)
    fireEvent.click(splitGroup)
    expect(
      editorSession().terminalSplitSizes.horizontal["terminal-1"]
    ).toBeGreaterThan(0)
    expect(
      editorSession().terminalSplitSizes.horizontal["terminal-3"]
    ).toBeGreaterThan(0)

    fireEvent.click(
      screen.getByRole("button", { name: "Close terminal panel" })
    )
    expect(editorSession().terminalOpen).toBe(false)

    fireEvent.click(screen.getByRole("button", { name: "Toggle terminal" }))
    expect(editorSession().terminalOpen).toBe(true)

    await screen.findByRole("button", { name: "Exit Terminal 3" })
    fireEvent.click(screen.getByRole("button", { name: "Exit Terminal 3" }))
    expect(editorSession().terminals).toEqual(["terminal-1"])
  })

  it("persists resized explorer and terminal panels from layout changes", async () => {
    render(<CodeApp windowId="window-1" />)
    await act(async () => {})

    fireEvent.click(
      screen.getByTestId("requested-horizontal-code-explorer-code-main")
    )
    expect(editorSession().explorerSize).toBe(27)

    const toggle = screen.getByRole("button", { name: "Toggle terminal" })
    fireEvent.click(toggle)
    await screen.findByRole("button", { name: "Exit Terminal 1" })
    expect(editorSession().terminalOpen).toBe(true)

    fireEvent.click(
      screen.getByTestId("requested-vertical-code-editor-code-terminal")
    )
    expect(editorSession().terminalSize).toBe(29)
  })
})
