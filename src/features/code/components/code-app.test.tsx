import { renderToString } from "react-dom/server"
import { beforeEach, describe, expect, it } from "vitest"

import { CodeApp } from "@/features/code/components/code-app"
import { CodeFileViewer } from "@/features/code/components/code-file-viewer"
import { CodeWorkspace } from "@/features/code/components/code-workspace"
import {
  createInitialEditorSession,
  type EditorSession,
} from "@/lib/code/session"
import { getWorkspaceFile } from "@/lib/code/workspace"
import { useEditorStore } from "@/store/editor"

const noop = () => {}

function renderWorkspace(session: EditorSession) {
  return renderToString(
    <CodeWorkspace
      windowId="window-1"
      focused={false}
      session={session}
      onOpenFile={noop}
      onCloseFile={noop}
      onSelectFile={noop}
      onToggleFolder={noop}
      onTerminalOpenChange={noop}
      onAddTerminal={noop}
      onSelectTerminal={noop}
      onCloseTerminal={noop}
      onToggleTerminalSplit={noop}
      onTerminalSplitSizeChange={noop}
      onPanelSizeChange={noop}
    />
  )
}

function renderViewer(
  path: string,
  options: { preview?: boolean; wrap?: boolean } = {}
) {
  const file = getWorkspaceFile(path)
  if (!file) {
    throw new Error(`Missing workspace file: ${path}`)
  }
  return renderToString(
    <CodeFileViewer
      file={file}
      preview={options.preview ?? false}
      onPreviewChange={noop}
      wrap={options.wrap ?? false}
      onWrapChange={noop}
    />
  )
}

describe("CodeApp", () => {
  beforeEach(() => {
    useEditorStore.setState({ sessions: {} })
  })

  it("renders the explorer, tabs, and active skill source", () => {
    const html = renderToString(<CodeApp windowId="window-1" />)

    expect(html).toContain('aria-label="Explorer"')
    expect(html).toContain("portfolio-skills")
    expect(html).toContain("Read-only")
    expect(html).toContain("skills")
    expect(html).toContain("frontend.json")
    expect(html).toContain("backend.yaml")
    expect(html).toContain("tools.md")
    expect(html).toContain("README.md")
    expect(html).toContain("profile.ts")
    expect(html).toContain("skills.json")

    expect(html).toContain('role="tablist"')
    expect(html).toContain('aria-label="Open files"')
    expect(html).toContain('aria-label="skills/frontend.json"')
    expect(html).toContain('aria-selected="true"')
    expect(html).toContain('aria-label="Close README.md"')
    expect(html).toContain('aria-current="page"')

    expect(html).toContain('aria-label="Editor for skills/frontend.json"')
    expect(html).toContain('data-numbered="true"')
    expect(html).toContain("years_of_experience")
    expect(html).toContain("&quot;React&quot;")
    expect(html).toContain('aria-label="Wrap lines"')
    expect(html).toContain('aria-label="Copy"')
    expect(html).toContain('aria-label="Toggle terminal"')
    expect(html).toContain('aria-keyshortcuts="Control+Backquote"')
    expect(html).toContain("1 Terminal")
    expect(html).not.toContain('aria-label="Code terminal"')
    expect(html).not.toContain('aria-label="Preview markdown"')
    expect(html).not.toContain("<iframe")
  })

  it("shows the README markdown source with a preview toggle", () => {
    const html = renderWorkspace({
      ...createInitialEditorSession(),
      openFiles: ["README.md"],
      activeFileId: "README.md",
      expandedFolders: ["skills"],
    })

    expect(html).toContain('aria-label="Editor for README.md"')
    expect(html).toContain('aria-label="Preview markdown"')
    expect(html).toContain("# Rizky Fauzi Ilmi")
    expect(html).not.toContain(">Rizky Fauzi Ilmi</h1>")
  })

  it("shows active file status beside the terminal toggle", () => {
    const html = renderWorkspace({
      ...createInitialEditorSession(),
      openFiles: ["skills/backend.yaml"],
      activeFileId: "skills/backend.yaml",
      expandedFolders: ["skills"],
    })

    expect(html).toContain('aria-label="Toggle terminal"')
    expect(html).toContain('data-slot="separator"')
    expect(html).toContain("skills/backend.yaml")
    expect(html).toContain("Read-only")
    expect(html).toMatch(/13<!-- --> <!-- -->lines/)
    expect(html).toContain(">yaml<")
  })

  it("uses stable panel ids for the resizable layout", () => {
    const html = renderWorkspace(createInitialEditorSession())

    expect(html).toContain('data-testid="code-explorer"')
    expect(html).toContain('data-testid="code-main"')
    expect(html).toContain('data-testid="code-editor"')
    expect(html).not.toContain('data-testid="code-terminal"')
  })

  it("renders terminal tabs, split controls, and single pane layout", () => {
    const html = renderWorkspace({
      ...createInitialEditorSession(),
      terminalOpen: true,
      terminals: ["terminal-1", "terminal-2"],
      activeTerminalId: "terminal-2",
      nextTerminalNumber: 3,
    })

    expect(html).toContain('aria-label="Terminal panel"')
    expect(html).toContain('aria-label="Terminal sessions"')
    expect(html).toContain('aria-label="Terminal 1"')
    expect(html).toContain('aria-label="Terminal 2"')
    expect(html).toContain('aria-selected="true"')
    expect(html).toContain('aria-label="Close Terminal 1"')
    expect(html).toContain('aria-label="New terminal"')
    expect(html).toContain('aria-label="Split terminals horizontally"')
    expect(html).toContain('aria-label="Split terminals vertically"')
    expect(html).toContain('aria-label="Close terminal panel"')
    expect(html).toContain("2 Terminal")
    expect(html).toContain('data-testid="code-terminal"')
    expect(html).not.toContain('data-testid="code-terminal-terminal-1"')
  })

  it("shows zero terminal count when no terminal panes remain", () => {
    const html = renderWorkspace({
      ...createInitialEditorSession(),
      terminals: [],
      activeTerminalId: null,
    })

    expect(html).toContain('aria-label="Toggle terminal"')
    expect(html).not.toContain("0 Terminal")
    expect(html).toMatch(/>Terminal<\/span>/)
  })

  it("renders split terminal panes for both orientations", () => {
    const horizontal = renderWorkspace({
      ...createInitialEditorSession(),
      terminalOpen: true,
      terminals: ["terminal-1", "terminal-2"],
      activeTerminalId: "terminal-1",
      nextTerminalNumber: 3,
      terminalSplit: "horizontal",
    })

    expect(horizontal).toContain('data-testid="code-terminal-terminal-1"')
    expect(horizontal).toContain('data-testid="code-terminal-terminal-2"')
    expect(horizontal).toContain('data-slot="resizable-handle"')
    expect(horizontal).toContain('aria-label="Split terminals horizontally"')
    expect(horizontal).toMatch(
      /aria-orientation="horizontal"|orientation="horizontal"/
    )

    const vertical = renderWorkspace({
      ...createInitialEditorSession(),
      terminalOpen: true,
      terminals: ["terminal-1", "terminal-2"],
      activeTerminalId: "terminal-1",
      nextTerminalNumber: 3,
      terminalSplit: "vertical",
    })

    expect(vertical).toContain('data-testid="code-terminal-terminal-1"')
    expect(vertical).toContain('data-testid="code-terminal-terminal-2"')
    expect(vertical).toContain('aria-label="Split terminals vertically"')
    expect(vertical).toMatch(
      /aria-orientation="vertical"|orientation="vertical"/
    )
  })

  it("renders an empty state when every tab is closed", () => {
    const html = renderWorkspace({
      ...createInitialEditorSession(),
      openFiles: [],
      activeFileId: null,
      expandedFolders: ["skills"],
    })

    expect(html).not.toContain('role="tablist"')
    expect(html).toContain("No file open")
    expect(html).toContain("Open README.md")
    expect(html).toContain("Pick a file from the Explorer")
  })
})

describe("CodeFileViewer", () => {
  it("renders a markdown file as sanitized preview content", () => {
    const html = renderViewer("README.md", { preview: true })
    const tools = renderViewer("skills/tools.md", { preview: true })

    expect(html).toContain('aria-label="Show markdown source"')
    expect(html).toContain('aria-pressed="true"')
    expect(html).toContain(">Rizky Fauzi Ilmi</h1>")
    expect(html).toContain(">What is inside</h2>")
    expect(html).toContain('data-slot="table"')
    expect(html).toContain("<blockquote")
    expect(html).toContain("skills --list")
    expect(html).not.toContain("# Rizky Fauzi Ilmi")
    expect(html).not.toContain('aria-label="Wrap lines"')

    expect(tools).toContain(">Tools &amp; Workflow</h1>")
    expect(tools).toContain("Git")
    expect(tools).toContain("Figma")
  })

  it("highlights source code with line numbers and wrap state", () => {
    const html = renderViewer("profile.ts", { wrap: true })
    const yaml = renderViewer("skills/backend.yaml")

    expect(html).toContain('aria-label="Editor for profile.ts"')
    expect(html).toContain(">TS</")
    expect(html).toContain('data-numbered="true"')
    expect(html).toContain('data-wrap="true"')
    expect(html).toContain("Full-Stack Developer")
    expect(html).toContain('aria-label="Wrap lines"')
    expect(html).toContain('aria-pressed="true"')
    expect(html).not.toContain("Read-only")
    expect(html).not.toContain("13 lines")

    expect(yaml).toContain('aria-label="Editor for skills/backend.yaml"')
    expect(yaml).toContain("YAML")
    expect(yaml).toContain("years_of_experience: 4")
    expect(yaml).not.toContain('aria-label="Preview markdown"')
    expect(yaml).not.toContain("Read-only")
  })
})
