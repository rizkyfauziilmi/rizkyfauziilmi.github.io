// @vitest-environment jsdom
import type * as React from "react"
import { act, fireEvent, render, screen } from "@testing-library/react"

import { CodeTerminalPanel } from "@/features/code/components/code-terminal-panel"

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

const terminalMock = vi.hoisted(() => ({ throwOn: null as string | null }))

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
  }) => {
    if (terminalMock.throwOn === sessionId) {
      throw new Error(`terminal ${sessionId} failed`)
    }
    return (
      <div
        data-testid={`code-terminal-${sessionId}`}
        data-label={label}
        data-focused={String(focused)}
        data-session-id={sessionId}
      >
        <button type="button" onClick={onClose}>
          Exit {label}
        </button>
      </div>
    )
  },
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

function renderPanel(
  overrides: Partial<React.ComponentProps<typeof CodeTerminalPanel>> = {}
) {
  const props = {
    windowId: "window-1",
    focused: true,
    terminals: ["terminal-1", "terminal-2"],
    activeTerminalId: "terminal-2",
    splitOrientation: null,
    splitSizes: { horizontal: {}, vertical: {} },
    onSelectTerminal: vi.fn(),
    onAddTerminal: vi.fn(),
    onCloseTerminal: vi.fn(),
    onToggleSplit: vi.fn(),
    onSplitSizeChange: vi.fn(),
    onClosePanel: vi.fn(),
    ...overrides,
  }
  const result = render(<CodeTerminalPanel {...props} />)
  return { ...result, props }
}

describe("CodeTerminalPanel", () => {
  afterEach(() => {
    terminalMock.throwOn = null
  })

  it("renders tabs and panes and forwards terminal controls", async () => {
    const { props } = renderPanel()

    expect(
      screen.getByRole("tablist", { name: "Terminal sessions" })
    ).toBeInTheDocument()
    expect(screen.getByRole("tab", { name: "Terminal 1" })).toHaveAttribute(
      "aria-selected",
      "false"
    )
    expect(screen.getByRole("tab", { name: "Terminal 2" })).toHaveAttribute(
      "aria-selected",
      "true"
    )

    const pane = await screen.findByTestId("code-terminal-window-1:terminal-2")
    expect(pane).toHaveAttribute("data-label", "Terminal 2")
    expect(pane).toHaveAttribute("data-focused", "true")

    fireEvent.pointerDown(pane)
    expect(props.onSelectTerminal).toHaveBeenCalledWith("terminal-2")

    fireEvent.click(screen.getByRole("tab", { name: "Terminal 1" }))
    expect(props.onSelectTerminal).toHaveBeenCalledWith("terminal-1")

    fireEvent.click(screen.getByRole("button", { name: "Close Terminal 1" }))
    expect(props.onCloseTerminal).toHaveBeenCalledWith("terminal-1")

    fireEvent.click(screen.getByRole("button", { name: "New terminal" }))
    expect(props.onAddTerminal).toHaveBeenCalled()

    fireEvent.click(
      screen.getByRole("button", { name: "Split terminals horizontally" })
    )
    expect(props.onToggleSplit).toHaveBeenCalledWith("horizontal")

    fireEvent.click(
      screen.getByRole("button", { name: "Split terminals vertically" })
    )
    expect(props.onToggleSplit).toHaveBeenCalledWith("vertical")

    fireEvent.click(
      screen.getByRole("button", { name: "Close terminal panel" })
    )
    expect(props.onClosePanel).toHaveBeenCalled()

    fireEvent.click(screen.getByRole("button", { name: "Exit Terminal 2" }))
    expect(props.onCloseTerminal).toHaveBeenCalledWith("terminal-2")
  })

  it("falls back to the first terminal when the active id is stale or empty", async () => {
    const { props, rerender } = renderPanel({
      focused: false,
      activeTerminalId: "missing",
    })

    expect(screen.getByRole("tab", { name: "Terminal 1" })).toHaveAttribute(
      "aria-selected",
      "true"
    )
    const pane = await screen.findByTestId("code-terminal-window-1")
    expect(pane).toHaveAttribute("data-focused", "false")

    rerender(
      <CodeTerminalPanel {...props} terminals={[]} activeTerminalId={null} />
    )
    expect(screen.queryByRole("tab")).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: /^Exit Terminal/ })
    ).not.toBeInTheDocument()

    rerender(
      <CodeTerminalPanel
        {...props}
        terminals={["terminal-2"]}
        activeTerminalId={null}
      />
    )
    await screen.findByTestId("code-terminal-window-1:terminal-2")
  })

  it("renders horizontal split panes and persists user split sizes", async () => {
    const { props } = renderPanel({
      terminals: ["terminal-1", "terminal-2", "terminal-3"],
      activeTerminalId: "terminal-1",
      splitOrientation: "horizontal",
      splitSizes: {
        horizontal: { "terminal-1": 50, "terminal-2": 50 },
        vertical: {},
      },
    })

    await act(async () => {})
    expect(
      screen.getByRole("button", { name: "Split terminals horizontally" })
    ).toHaveAttribute("aria-pressed", "true")
    expect(
      screen.getByRole("button", { name: "Split terminals vertically" })
    ).toHaveAttribute("aria-pressed", "false")

    expect(await screen.findByTestId("code-terminal-window-1")).toHaveAttribute(
      "data-focused",
      "true"
    )
    expect(
      screen.getByTestId("code-terminal-window-1:terminal-2")
    ).toHaveAttribute("data-focused", "false")
    expect(
      screen.getByTestId("code-terminal-window-1:terminal-3")
    ).toHaveAttribute("data-focused", "false")

    const fallback = screen.getByTestId(/^fallback-/)
    const onSplitSizeChange = vi.mocked(props.onSplitSizeChange)
    fireEvent.click(fallback)
    expect(onSplitSizeChange).toHaveBeenCalledWith(
      "horizontal",
      expect.any(Object)
    )
    const sizes = onSplitSizeChange.mock.calls.at(-1)?.[1] as Record<
      string,
      number
    >
    expect(Object.keys(sizes)).toHaveLength(3)
    expect(
      Object.values(sizes).reduce((sum, size) => sum + size, 0)
    ).toBeCloseTo(100, 1)

    const calls = onSplitSizeChange.mock.calls.length
    fireEvent.click(screen.getByTestId(/^requested-/))
    expect(onSplitSizeChange).toHaveBeenCalledTimes(calls + 1)
    const requested = onSplitSizeChange.mock.calls.at(-1)?.[1] as Record<
      string,
      number
    >
    expect(Object.keys(requested)).toHaveLength(3)

    fireEvent.click(screen.getByTestId(/^empty-/))
    expect(props.onSplitSizeChange).toHaveBeenCalledTimes(calls + 1)

    fireEvent.click(screen.getByTestId(/^passive-/))
    expect(props.onSplitSizeChange).toHaveBeenCalledTimes(calls + 1)
  })

  it("isolates a crashing terminal pane and closes or retries it", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {})
    terminalMock.throwOn = "window-1:terminal-2"

    const { props } = renderPanel()

    expect(await screen.findByText("Terminal crashed")).toBeInTheDocument()
    expect(
      screen.getByText("terminal window-1:terminal-2 failed")
    ).toBeInTheDocument()
    expect(screen.getByRole("tab", { name: "Terminal 1" })).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Close terminal" }))
    expect(props.onCloseTerminal).toHaveBeenCalledWith("terminal-2")

    terminalMock.throwOn = null
    fireEvent.click(screen.getByRole("button", { name: "Retry" }))
    expect(
      await screen.findByTestId("code-terminal-window-1:terminal-2")
    ).toBeInTheDocument()

    consoleError.mockRestore()
  })
})
