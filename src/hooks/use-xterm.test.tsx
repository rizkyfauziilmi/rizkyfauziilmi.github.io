// @vitest-environment jsdom
import {
  act,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react"

import { useXterm } from "@/hooks/use-xterm"
import { USER } from "@/lib/session/profile"
import type { TerminalEffect } from "@/lib/terminal/terminal-shell"
import { useTerminalStore } from "@/store/terminal"

const xtermMock = vi.hoisted(() => {
  const terminals: MockTerminal[] = []
  const onDataDisposers: Array<ReturnType<typeof vi.fn>> = []
  const fit = vi.fn()

  class MockTerminal {
    options: Record<string, unknown>
    dataHandler: ((data: string) => void) | null = null
    loadAddon = vi.fn()
    open = vi.fn()
    write = vi.fn()
    focus = vi.fn()
    dispose = vi.fn()
    onData = vi.fn((handler: (data: string) => void) => {
      this.dataHandler = handler
      const dispose = vi.fn()
      onDataDisposers.push(dispose)
      return { dispose }
    })

    constructor(options: Record<string, unknown>) {
      this.options = options
      terminals.push(this)
    }
  }

  class MockFitAddon {
    fit = fit
  }

  return { terminals, onDataDisposers, fit, MockTerminal, MockFitAddon }
})

vi.mock("@xterm/xterm", () => ({ Terminal: xtermMock.MockTerminal }))
vi.mock("@xterm/addon-fit", () => ({ FitAddon: xtermMock.MockFitAddon }))

function Host({
  windowId,
  username,
  focused,
  onEffect,
}: {
  windowId: string
  username: string
  focused: boolean
  onEffect: (effect: TerminalEffect) => void
}) {
  const ref = useXterm({ windowId, username, focused, onEffect })
  return <div ref={ref} data-testid="terminal-host" />
}

function mockFonts() {
  let resolveFonts: (() => void) | undefined
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: {
      ready: new Promise<void>((resolve) => {
        resolveFonts = resolve
      }),
    },
  })
  return () => resolveFonts?.()
}

function mockResizeObserver() {
  const callbacks: ResizeObserverCallback[] = []
  const observe = vi.fn()
  const disconnect = vi.fn()

  class MockResizeObserver {
    constructor(callback: ResizeObserverCallback) {
      callbacks.push(callback)
    }
    observe = observe
    unobserve = vi.fn()
    disconnect = disconnect
  }

  vi.stubGlobal("ResizeObserver", MockResizeObserver)
  return { callbacks, observe, disconnect }
}

describe("useXterm", () => {
  beforeEach(() => {
    xtermMock.terminals.length = 0
    xtermMock.onDataDisposers.length = 0
    xtermMock.fit.mockReset()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    document.documentElement.classList.remove("dark", "light")
  })

  it("does nothing when the container ref is not attached", () => {
    renderHook(() =>
      useXterm({
        windowId: "term-unattached",
        username: USER.username,
        focused: false,
        onEffect: vi.fn(),
      })
    )

    expect(xtermMock.terminals).toHaveLength(0)
  })

  it("mounts, replays, forwards input, re-themes, refits, and cleans up", async () => {
    const resolveFonts = mockFonts()
    const resize = mockResizeObserver()
    const tokenMap: Record<string, string> = { "--foreground": "#112233" }
    vi.spyOn(window, "getComputedStyle").mockImplementation(
      () =>
        ({
          getPropertyValue: (name: string) => tokenMap[name] ?? "",
        }) as CSSStyleDeclaration
    )
    xtermMock.fit.mockImplementationOnce(() => {
      throw new Error("unmeasurable")
    })

    const onEffect = vi.fn()
    const { rerender, unmount } = render(
      <Host
        windowId="term-1"
        username={USER.username}
        focused={false}
        onEffect={onEffect}
      />
    )

    expect(xtermMock.terminals).toHaveLength(1)
    const terminal = xtermMock.terminals[0]
    const container = screen.getByTestId("terminal-host")
    expect(terminal.loadAddon).toHaveBeenCalledTimes(1)
    expect(terminal.open).toHaveBeenCalledWith(container)

    const session = useTerminalStore.getState().sessions["term-1"]
    expect(terminal.write).toHaveBeenCalledWith(session.transcript)
    expect(terminal.options.theme).toMatchObject({
      foreground: "#112233",
      scrollbarSliderBackground: "rgba(17, 34, 51, 0.18)",
    })
    expect(xtermMock.fit).toHaveBeenCalledTimes(1)
    expect(resize.observe).toHaveBeenCalledWith(container)

    await act(async () => {
      resolveFonts()
      await Promise.resolve()
    })
    expect(xtermMock.fit).toHaveBeenCalledTimes(2)

    act(() => {
      terminal.dataHandler?.("echo hi\r")
    })
    expect(terminal.write.mock.calls.at(-1)?.[0]).toContain("hi")
    expect(onEffect).not.toHaveBeenCalled()

    tokenMap["--foreground"] = "var(--foreground)"
    await act(async () => {
      document.documentElement.classList.add("dark")
    })
    await waitFor(() =>
      expect(terminal.options.theme).toMatchObject({
        foreground: "var(--foreground)",
      })
    )
    expect(
      (terminal.options.theme as Record<string, unknown>)
        .scrollbarSliderBackground
    ).toBeUndefined()

    act(() => {
      terminal.dataHandler?.("theme light\r")
    })
    expect(onEffect).toHaveBeenCalledWith({ type: "setTheme", theme: "light" })

    act(() => {
      resize.callbacks[0]?.([], {} as ResizeObserver)
    })
    expect(xtermMock.fit).toHaveBeenCalledTimes(3)

    rerender(
      <Host
        windowId="term-1"
        username={USER.username}
        focused
        onEffect={onEffect}
      />
    )
    expect(terminal.focus).toHaveBeenCalledTimes(1)
    rerender(
      <Host
        windowId="term-1"
        username={USER.username}
        focused={false}
        onEffect={onEffect}
      />
    )
    expect(terminal.focus).toHaveBeenCalledTimes(1)

    const writes = terminal.write.mock.calls.length
    const effects = onEffect.mock.calls.length
    useTerminalStore.setState({ sessions: {} })
    act(() => {
      terminal.dataHandler?.("echo missing\r")
    })
    expect(terminal.write).toHaveBeenCalledTimes(writes)
    expect(onEffect).toHaveBeenCalledTimes(effects)

    useTerminalStore.setState({
      processInput: () => ({
        output: "",
        effects: [{ type: "setTheme", theme: "dark" }],
      }),
    })
    act(() => {
      terminal.dataHandler?.("silent\r")
    })
    expect(terminal.write).toHaveBeenCalledTimes(writes)
    expect(onEffect).toHaveBeenLastCalledWith({
      type: "setTheme",
      theme: "dark",
    })

    container.appendChild(document.createElement("span"))
    unmount()
    expect(xtermMock.onDataDisposers[0]).toHaveBeenCalledTimes(1)
    expect(terminal.dispose).toHaveBeenCalledTimes(1)
    expect(resize.disconnect).toHaveBeenCalledTimes(1)
    expect(container.childElementCount).toBe(0)
  })

  it("refits after fonts load and skips stale work after unmount", async () => {
    const resolveFonts = mockFonts()
    mockResizeObserver()

    const { unmount } = render(
      <Host
        windowId="term-2"
        username={USER.username}
        focused={false}
        onEffect={vi.fn()}
      />
    )
    const terminal = xtermMock.terminals[0]
    expect(xtermMock.fit).toHaveBeenCalledTimes(1)
    expect(terminal.focus).not.toHaveBeenCalled()

    unmount()
    await act(async () => {
      resolveFonts()
      await Promise.resolve()
    })
    expect(xtermMock.fit).toHaveBeenCalledTimes(1)
  })
})
