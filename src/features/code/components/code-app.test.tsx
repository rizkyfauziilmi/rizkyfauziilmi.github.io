// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from "@testing-library/react"

import { CodeApp } from "@/features/code/components/code-app"
import { CodeFileViewer } from "@/features/code/components/code-file-viewer"
import { CodeWorkspace } from "@/features/code/components/code-workspace"
import {
  createInitialEditorSession,
  type EditorSession,
} from "@/lib/code/session"
import { getWorkspaceFile } from "@/lib/code/workspace"

const noop = () => {}

async function renderWorkspace(session: EditorSession) {
  const result = render(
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
  await act(async () => {})
  return result
}

function renderViewer(
  path: string,
  options: { preview?: boolean; wrap?: boolean } = {}
) {
  const file = getWorkspaceFile(path)
  if (!file) {
    throw new Error(`Missing workspace file: ${path}`)
  }
  return render(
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
  it("renders the explorer, tabs, and README preview by default", async () => {
    const { container } = render(<CodeApp windowId="window-1" />)
    await act(async () => {})

    const explorer = screen.getByLabelText("Explorer")
    expect(within(explorer).getByText("portfolio-skills")).toBeInTheDocument()
    expect(within(explorer).getByText("Read-only")).toBeInTheDocument()
    expect(within(explorer).getByText("skills")).toBeInTheDocument()
    expect(within(explorer).getByText("frontend.json")).toBeInTheDocument()
    expect(within(explorer).getByText("backend.yaml")).toBeInTheDocument()
    expect(within(explorer).getByText("tools.md")).toBeInTheDocument()
    expect(within(explorer).getByText("README.md")).toBeInTheDocument()
    expect(within(explorer).getByText("profile.ts")).toBeInTheDocument()
    expect(within(explorer).getByText("skills.json")).toBeInTheDocument()
    expect(
      within(explorer).getByText("README.md").closest('[aria-current="page"]')
    ).not.toBeNull()

    const tablist = screen.getByRole("tablist", { name: "Open files" })
    expect(tablist).toBeInTheDocument()
    expect(screen.getByRole("tab", { name: "README.md" })).toHaveAttribute(
      "aria-selected",
      "true"
    )
    expect(
      screen.getByRole("button", { name: "Close README.md" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("tab", { name: "skills/frontend.json" })
    ).toHaveAttribute("aria-label", "skills/frontend.json")

    const editor = screen.getByLabelText("Editor for README.md")
    expect(
      screen.getByRole("button", { name: "Show markdown source" })
    ).toHaveAttribute("aria-pressed", "true")
    expect(
      screen.getByRole("heading", { level: 1, name: "Rizky Fauzi Ilmi" })
    ).toBeInTheDocument()
    expect(editor.textContent).not.toContain("# Rizky Fauzi Ilmi")
    expect(
      screen.queryByRole("button", { name: "Wrap lines" })
    ).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Copy" })).toBeInTheDocument()
    const terminalToggle = screen.getByRole("button", {
      name: "Toggle terminal",
    })
    expect(terminalToggle).toHaveAttribute(
      "aria-keyshortcuts",
      "Control+Backquote"
    )
    expect(terminalToggle).toHaveTextContent("1 Terminal")
    expect(screen.queryByLabelText("Code terminal")).not.toBeInTheDocument()
    expect(container.querySelector("iframe")).toBeNull()
  })

  it("toggles the README preview to source and back", async () => {
    await renderWorkspace({
      ...createInitialEditorSession(),
      openFiles: ["README.md"],
      activeFileId: "README.md",
      expandedFolders: ["skills"],
    })

    const editor = screen.getByLabelText("Editor for README.md")
    fireEvent.click(
      screen.getByRole("button", { name: "Show markdown source" })
    )
    expect(
      screen.getByRole("button", { name: "Preview markdown" })
    ).toBeInTheDocument()
    expect(editor.textContent).toContain("# Rizky Fauzi Ilmi")
    expect(
      screen.queryByRole("heading", {
        level: 1,
        name: "Rizky Fauzi Ilmi",
      })
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Wrap lines" })
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Preview markdown" }))
    expect(
      screen.getByRole("heading", { level: 1, name: "Rizky Fauzi Ilmi" })
    ).toBeInTheDocument()
  })

  it("shows active file status beside the terminal toggle", async () => {
    const { container } = await renderWorkspace({
      ...createInitialEditorSession(),
      openFiles: ["skills/backend.yaml"],
      activeFileId: "skills/backend.yaml",
      expandedFolders: ["skills"],
    })

    expect(
      screen.getByRole("button", { name: "Toggle terminal" })
    ).toBeInTheDocument()
    expect(container.querySelector('[data-slot="separator"]')).not.toBeNull()
    expect(container.textContent).toContain("skills/backend.yaml")
    expect(screen.getAllByText("Read-only").length).toBeGreaterThanOrEqual(2)
    expect(container.textContent).toMatch(/6\s+lines/)
    expect(container.textContent).toContain("YAML")
  })

  it("uses stable panel ids for the resizable layout", async () => {
    const { container } = await renderWorkspace(createInitialEditorSession())

    expect(
      container.querySelector('[data-testid="code-explorer"]')
    ).not.toBeNull()
    expect(container.querySelector('[data-testid="code-main"]')).not.toBeNull()
    expect(
      container.querySelector('[data-testid="code-editor"]')
    ).not.toBeNull()
    expect(container.querySelector('[data-testid="code-terminal"]')).toBeNull()
  })

  it("renders terminal tabs, split controls, and single pane layout", async () => {
    const { container } = await renderWorkspace({
      ...createInitialEditorSession(),
      terminalOpen: true,
      terminals: ["terminal-1", "terminal-2"],
      activeTerminalId: "terminal-2",
      nextTerminalNumber: 3,
    })

    expect(screen.getByLabelText("Terminal panel")).toBeInTheDocument()
    expect(
      screen.getByRole("tablist", { name: "Terminal sessions" })
    ).toBeInTheDocument()
    expect(screen.getByRole("tab", { name: "Terminal 1" })).toBeInTheDocument()
    expect(screen.getByRole("tab", { name: "Terminal 2" })).toHaveAttribute(
      "aria-selected",
      "true"
    )
    expect(
      screen.getByRole("button", { name: "Close Terminal 1" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "New terminal" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Split terminals horizontally" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Split terminals vertically" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Close terminal panel" })
    ).toBeInTheDocument()
    expect(screen.getByText("2 Terminal")).toBeInTheDocument()
    expect(
      container.querySelector('[data-testid="code-terminal"]')
    ).not.toBeNull()
    expect(
      container.querySelector('[data-testid="code-terminal-terminal-1"]')
    ).toBeNull()
  })

  it("shows zero terminal count when no terminal panes remain", async () => {
    await renderWorkspace({
      ...createInitialEditorSession(),
      terminals: [],
      activeTerminalId: null,
    })

    const toggle = screen.getByRole("button", { name: "Toggle terminal" })
    expect(toggle).toHaveTextContent(/^Terminal$/)
    expect(toggle).not.toHaveTextContent("0 Terminal")
  })

  it("renders split terminal panes for both orientations", async () => {
    const horizontal = await renderWorkspace({
      ...createInitialEditorSession(),
      terminalOpen: true,
      terminals: ["terminal-1", "terminal-2"],
      activeTerminalId: "terminal-1",
      nextTerminalNumber: 3,
      terminalSplit: "horizontal",
    })

    expect(
      horizontal.container.querySelector(
        '[data-testid="code-terminal-terminal-1"]'
      )
    ).not.toBeNull()
    expect(
      horizontal.container.querySelector(
        '[data-testid="code-terminal-terminal-2"]'
      )
    ).not.toBeNull()
    expect(
      horizontal.container.querySelector('[data-slot="resizable-handle"]')
    ).not.toBeNull()
    expect(
      screen.getByRole("button", { name: "Split terminals horizontally" })
    ).toBeInTheDocument()
    expect(
      horizontal.container.querySelector(
        '[aria-orientation="horizontal"], [orientation="horizontal"]'
      )
    ).not.toBeNull()
    horizontal.unmount()

    const vertical = await renderWorkspace({
      ...createInitialEditorSession(),
      terminalOpen: true,
      terminals: ["terminal-1", "terminal-2"],
      activeTerminalId: "terminal-1",
      nextTerminalNumber: 3,
      terminalSplit: "vertical",
    })

    expect(
      vertical.container.querySelector(
        '[data-testid="code-terminal-terminal-1"]'
      )
    ).not.toBeNull()
    expect(
      vertical.container.querySelector(
        '[data-testid="code-terminal-terminal-2"]'
      )
    ).not.toBeNull()
    expect(
      screen.getByRole("button", { name: "Split terminals vertically" })
    ).toBeInTheDocument()
    expect(
      vertical.container.querySelector(
        '[aria-orientation="vertical"], [orientation="vertical"]'
      )
    ).not.toBeNull()
  })

  it("renders an empty state when every tab is closed", async () => {
    await renderWorkspace({
      ...createInitialEditorSession(),
      openFiles: [],
      activeFileId: null,
      expandedFolders: ["skills"],
    })

    expect(screen.queryByRole("tablist")).not.toBeInTheDocument()
    expect(screen.getByText("No file open")).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Open README.md" })
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Pick a file from the Explorer/)
    ).toBeInTheDocument()
  })
})

describe("CodeFileViewer", () => {
  it("renders a markdown file as sanitized preview content", () => {
    const markdown = renderViewer("README.md", { preview: true })
    const tools = renderViewer("skills/tools.md", { preview: true })

    expect(
      within(markdown.container).getByRole("button", {
        name: "Show markdown source",
      })
    ).toHaveAttribute("aria-pressed", "true")
    const markdownView = within(markdown.container)
    expect(
      markdownView.getByRole("heading", {
        level: 1,
        name: "Rizky Fauzi Ilmi",
      })
    ).toBeInTheDocument()
    expect(
      markdownView.getByRole("heading", { level: 2, name: "What is inside" })
    ).toBeInTheDocument()
    expect(
      markdown.container.querySelector('[data-slot="table"]')
    ).not.toBeNull()
    expect(markdown.container.querySelector("blockquote")).not.toBeNull()
    expect(markdownView.getByText(/skills --list/)).toBeInTheDocument()
    expect(markdown.container.textContent).not.toContain("# Rizky Fauzi Ilmi")
    expect(
      markdown.container.querySelector('[aria-label="Wrap lines"]')
    ).toBeNull()

    const toolsView = within(tools.container)
    expect(
      toolsView.getByRole("heading", { level: 1, name: "Tools & Workflow" })
    ).toBeInTheDocument()
    expect(toolsView.getByText(/Git/)).toBeInTheDocument()
    expect(toolsView.getByText(/Zed \(Code Editor\)/)).toBeInTheDocument()
  })

  it("highlights source code with line numbers and wrap state", () => {
    const ts = renderViewer("profile.ts", { wrap: true })
    const yaml = renderViewer("skills/backend.yaml")

    const tsView = within(ts.container)
    expect(tsView.getByLabelText("Editor for profile.ts")).toBeInTheDocument()
    expect(ts.container.textContent).toContain("TS")
    expect(ts.container.querySelector('[data-numbered="true"]')).not.toBeNull()
    expect(ts.container.querySelector('[data-wrap="true"]')).not.toBeNull()
    expect(ts.container.textContent).toContain("Software Developer")
    const wrap = tsView.getByRole("button", { name: "Wrap lines" })
    expect(wrap).toBeInTheDocument()
    expect(wrap).toHaveAttribute("aria-pressed", "true")
    expect(ts.container.textContent).not.toContain("Read-only")
    expect(ts.container.textContent).not.toContain("13 lines")

    expect(
      within(yaml.container).getByLabelText("Editor for skills/backend.yaml")
    ).toBeInTheDocument()
    expect(yaml.container.textContent).toContain("YAML")
    expect(yaml.container.textContent).toContain("Node.js")
    expect(
      yaml.container.querySelector('[aria-label="Preview markdown"]')
    ).toBeNull()
    expect(yaml.container.textContent).not.toContain("Read-only")
  })
})
