// @vitest-environment jsdom
import {
  act,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react"

import { useXterm } from "@/hooks/use-xterm"
import { TRACKS } from "@/lib/music/tracks"
import { USER } from "@/lib/session/profile"
import type { TerminalEffect } from "@/lib/terminal/terminal-shell"
import { useMusicPlaybackStore } from "@/store/music-playback"
import { useMusicStore } from "@/store/music"
import { useSettingsStore } from "@/store/settings"
import { useTerminalStore } from "@/store/terminal"

const engineMock = vi.hoisted(() => ({
  getAudioGraph: vi.fn<
    () => { context: AudioContext; source: AudioNode } | null
  >(() => null),
  getGain: vi.fn(() => 1),
  play: vi.fn(() => Promise.resolve()),
  pause: vi.fn(),
  seekTo: vi.fn(),
  getCurrentTime: vi.fn(() => null as number | null),
}))

vi.mock("@/lib/music/engine", () => ({ musicEngine: engineMock }))

const audioMotionMock = vi.hoisted(() => {
  const instances: Array<{
    options: { onCanvasDraw?: (instance: unknown) => void }
    getBars: () => Array<{ freq: number; value: [number] }>
    destroy: ReturnType<typeof vi.fn>
  }> = []
  const AudioMotionAnalyzer = vi.fn(function (options: {
    onCanvasDraw?: (instance: unknown) => void
  }) {
    const instance = {
      options,
      getBars: () => [{ freq: 100, value: [0.5] as [number] }],
      destroy: vi.fn(),
    }
    instances.push(instance)
    return instance
  })
  return { AudioMotionAnalyzer, instances }
})

vi.mock("audiomotion-analyzer", () => ({
  AudioMotionAnalyzer: audioMotionMock.AudioMotionAnalyzer,
}))

const xtermMock = vi.hoisted(() => {
  const terminals: MockTerminal[] = []
  const onDataDisposers: Array<ReturnType<typeof vi.fn>> = []
  const onResizeDisposers: Array<ReturnType<typeof vi.fn>> = []
  const fit = vi.fn()

  class MockTerminal {
    options: Record<string, unknown>
    cols = 80
    rows = 24
    dataHandler: ((data: string) => void) | null = null
    resizeHandler: (() => void) | null = null
    loadAddon = vi.fn()
    open = vi.fn()
    write = vi.fn((_data: string, callback?: () => void) => {
      callback?.()
    })
    focus = vi.fn()
    dispose = vi.fn()
    onData = vi.fn((handler: (data: string) => void) => {
      this.dataHandler = handler
      const dispose = vi.fn()
      onDataDisposers.push(dispose)
      return { dispose }
    })
    onResize = vi.fn((handler: () => void) => {
      this.resizeHandler = handler
      const dispose = vi.fn()
      onResizeDisposers.push(dispose)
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

  return {
    terminals,
    onDataDisposers,
    onResizeDisposers,
    fit,
    MockTerminal,
    MockFitAddon,
  }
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
    xtermMock.onResizeDisposers.length = 0
    xtermMock.fit.mockReset()
    audioMotionMock.instances.length = 0
    audioMotionMock.AudioMotionAnalyzer.mockClear()
    engineMock.getAudioGraph.mockReset()
    engineMock.getAudioGraph.mockReturnValue(null)
    engineMock.getGain.mockReset()
    engineMock.getGain.mockReturnValue(1)
    engineMock.play.mockClear()
    engineMock.pause.mockClear()
    engineMock.seekTo.mockClear()
    engineMock.getCurrentTime.mockClear()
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
    expect(xtermMock.onResizeDisposers[0]).toHaveBeenCalledTimes(1)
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

  it("launches the spectrum TUI, routes input to it, and restores the shell", () => {
    mockFonts()
    mockResizeObserver()
    const onEffect = vi.fn()
    const { unmount } = render(
      <Host
        windowId="term-tui"
        username={USER.username}
        focused={false}
        onEffect={onEffect}
      />
    )
    const terminal = xtermMock.terminals[0]
    const writesBefore = terminal.write.mock.calls.length

    act(() => {
      terminal.dataHandler?.("spectrum\r")
    })
    const launchWrites = terminal.write.mock.calls
      .slice(writesBefore)
      .map((call) => call[0] as string)
    expect(onEffect).not.toHaveBeenCalled()
    expect(launchWrites.some((data) => data.includes("\x1b[?1049h"))).toBe(true)
    expect(launchWrites.join("")).toContain("KSE AUDIO SPECTRUM")
    const session = useTerminalStore.getState().sessions["term-tui"]
    const transcriptAfterLaunch = session?.transcript

    // While the TUI is active, keys and resizes never reach the shell.
    const activeWrites = terminal.write.mock.calls.length
    act(() => {
      terminal.dataHandler?.("x")
      terminal.dataHandler?.("\x1b[Z")
    })
    expect(terminal.write).toHaveBeenCalledTimes(activeWrites)
    expect(useTerminalStore.getState().sessions["term-tui"]?.transcript).toBe(
      transcriptAfterLaunch
    )
    terminal.cols = 60
    terminal.rows = 18
    act(() => {
      terminal.resizeHandler?.()
    })
    expect(
      (terminal.write.mock.calls.at(-1)?.[0] as string).includes("\x1b[2J")
    ).toBe(true)

    act(() => {
      terminal.dataHandler?.("q")
    })
    expect(terminal.write.mock.calls.at(-1)?.[0]).toBe(
      "\x1b[0m\x1b[?25h\x1b[?1049l"
    )
    expect(useTerminalStore.getState().sessions["term-tui"]?.transcript).toBe(
      transcriptAfterLaunch
    )

    // The shell handles input again after quitting.
    act(() => {
      terminal.dataHandler?.("echo after-tui\r")
    })
    expect(terminal.write.mock.calls.at(-1)?.[0]).toContain("after-tui")

    // Unmounting an active TUI disposes it without writing a leave sequence,
    // keeping the persisted marker so the next mount resumes it.
    act(() => {
      terminal.dataHandler?.("spectrum\r")
    })
    const writesBeforeUnmount = terminal.write.mock.calls.length
    unmount()
    expect(terminal.write).toHaveBeenCalledTimes(writesBeforeUnmount)
    expect(xtermMock.onResizeDisposers[0]).toHaveBeenCalledTimes(1)
    expect(useTerminalStore.getState().sessions["term-tui"]?.activeTui).toBe(
      "spectrum"
    )

    const restored = render(
      <Host
        windowId="term-tui"
        username={USER.username}
        focused={false}
        onEffect={onEffect}
      />
    )
    const restoredTerminal = xtermMock.terminals[1]
    const restoredWrites = restoredTerminal.write.mock.calls
      .map((call) => call[0] as string)
      .join("")
    expect(restoredWrites).toContain("\x1b[?1049h")
    expect(restoredWrites).toContain("KSE AUDIO SPECTRUM")

    const transcriptBeforeInput =
      useTerminalStore.getState().sessions["term-tui"]?.transcript
    act(() => {
      restoredTerminal.dataHandler?.("x")
    })
    expect(useTerminalStore.getState().sessions["term-tui"]?.transcript).toBe(
      transcriptBeforeInput
    )

    act(() => {
      restoredTerminal.dataHandler?.("q")
    })
    expect(restoredTerminal.write.mock.calls.at(-1)?.[0]).toBe(
      "\x1b[0m\x1b[?25h\x1b[?1049l"
    )
    expect(
      useTerminalStore.getState().sessions["term-tui"]?.activeTui
    ).toBeNull()
    restored.unmount()
  })

  it("launches and resumes spectrum offline in OFFLINE mode", () => {
    mockFonts()
    mockResizeObserver()
    useSettingsStore.setState({ wifi: false, wifiNetworkId: null })
    useMusicStore.setState({
      active: false,
      currentId: TRACKS[0].id,
      queue: TRACKS.map((track) => track.id),
    })
    const onEffect = vi.fn()
    const { unmount } = render(
      <Host
        windowId="term-offline-tui"
        username={USER.username}
        focused={false}
        onEffect={onEffect}
      />
    )
    const terminal = xtermMock.terminals[0]
    const writesBefore = terminal.write.mock.calls.length

    act(() => {
      terminal.dataHandler?.("spectrum\r")
    })
    const writes = terminal.write.mock.calls
      .slice(writesBefore)
      .map((call) => call[0] as string)
      .join("")
    expect(writes).toContain("\x1b[?1049h")
    expect(writes).toContain("KSE AUDIO SPECTRUM")
    expect(writes).toContain("OFFLINE")
    expect(
      useTerminalStore.getState().sessions["term-offline-tui"]?.activeTui
    ).toBe("spectrum")

    // Playback keys show feedback offline instead of reaching the engine.
    const feedbackBefore = terminal.write.mock.calls.length
    act(() => {
      terminal.dataHandler?.(" ")
    })
    const feedback = terminal.write.mock.calls
      .slice(feedbackBefore)
      .map((call) => call[0] as string)
      .join("")
    expect(feedback).toContain("Wi-Fi offline")
    expect(engineMock.play).not.toHaveBeenCalled()
    unmount()

    useTerminalStore.setState({
      sessions: {
        ...useTerminalStore.getState().sessions,
      },
    })
    useTerminalStore.getState().setActiveTui("term-offline-tui", "spectrum")
    const restored = render(
      <Host
        windowId="term-offline-tui"
        username={USER.username}
        focused={false}
        onEffect={onEffect}
      />
    )
    const restoredTerminal = xtermMock.terminals[1]
    const restoredWrites = restoredTerminal.write.mock.calls
      .map((call) => call[0] as string)
      .join("")
    expect(restoredWrites).toContain("\x1b[?1049h")
    expect(restoredWrites).toContain("OFFLINE")
    expect(
      useTerminalStore.getState().sessions["term-offline-tui"]?.activeTui
    ).toBe("spectrum")

    act(() => {
      useSettingsStore.setState({ wifi: true, wifiNetworkId: "kyranet" })
    })
    act(() => {
      restoredTerminal.dataHandler?.(" ")
    })
    expect(engineMock.play).toHaveBeenCalled()
    restored.unmount()
  })

  it("keeps an open spectrum TUI offline with feedback until reconnect", () => {
    mockFonts()
    mockResizeObserver()
    useMusicStore.setState({
      active: false,
      currentId: TRACKS[0].id,
      queue: TRACKS.map((track) => track.id),
    })
    const { unmount } = render(
      <Host
        windowId="term-offline-session"
        username={USER.username}
        focused={false}
        onEffect={vi.fn()}
      />
    )
    const terminal = xtermMock.terminals[0]
    act(() => {
      terminal.dataHandler?.("spectrum\r")
    })

    act(() => {
      useSettingsStore.setState({ wifi: false, wifiNetworkId: null })
    })
    const offlineWrites = terminal.write.mock.calls
      .slice(-2)
      .map((call) => call[0] as string)
      .join("")
    expect(offlineWrites).toContain("OFFLINE")

    const writesBefore = terminal.write.mock.calls.length
    act(() => {
      terminal.dataHandler?.(" ")
    })
    const feedback = terminal.write.mock.calls
      .slice(writesBefore)
      .map((call) => call[0] as string)
      .join("")
    expect(feedback).toContain("Wi-Fi offline")
    expect(engineMock.play).not.toHaveBeenCalled()

    act(() => {
      useSettingsStore.setState({ wifi: true, wifiNetworkId: "kyranet" })
    })
    act(() => {
      terminal.dataHandler?.(" ")
    })
    expect(engineMock.play).toHaveBeenCalled()

    act(() => {
      terminal.dataHandler?.("q")
    })
    expect(
      useTerminalStore.getState().sessions["term-offline-session"]?.activeTui
    ).toBeNull()
    unmount()
  })

  it("wires spectrum media controls to playback and music stores", () => {
    mockFonts()
    mockResizeObserver()
    useMusicStore.setState({
      active: false,
      currentId: TRACKS[0].id,
      queue: TRACKS.map((track) => track.id),
      position: 0,
      playerVolume: 80,
      repeat: "off",
      shuffle: false,
    })
    useMusicPlaybackStore.setState({
      status: "paused",
      currentTime: 0,
      duration: TRACKS[0].duration,
      error: null,
    })
    const { unmount } = render(
      <Host
        windowId="term-controls"
        username={USER.username}
        focused={false}
        onEffect={vi.fn()}
      />
    )
    const terminal = xtermMock.terminals[0]
    act(() => {
      terminal.dataHandler?.("spectrum\r")
    })
    const transcript =
      useTerminalStore.getState().sessions["term-controls"]?.transcript

    act(() => {
      terminal.dataHandler?.(" ")
    })
    expect(useMusicStore.getState().active).toBe(true)
    expect(["loading", "playing"]).toContain(
      useMusicPlaybackStore.getState().status
    )

    act(() => {
      terminal.dataHandler?.("n")
    })
    expect(useMusicStore.getState().currentId).toBe(TRACKS[1].id)

    act(() => {
      terminal.dataHandler?.("p")
    })
    expect(useMusicStore.getState().currentId).toBe(TRACKS[0].id)

    act(() => {
      terminal.dataHandler?.("\x1b[C")
    })
    expect(useMusicPlaybackStore.getState().currentTime).toBe(5)
    expect(engineMock.seekTo).toHaveBeenLastCalledWith(5)

    act(() => {
      terminal.dataHandler?.("\x1b[D")
    })
    expect(useMusicPlaybackStore.getState().currentTime).toBe(0)

    act(() => {
      terminal.dataHandler?.("\x1b[A")
    })
    expect(useMusicStore.getState().playerVolume).toBe(85)
    act(() => {
      terminal.dataHandler?.("\x1b[B")
    })
    expect(useMusicStore.getState().playerVolume).toBe(80)

    act(() => {
      terminal.dataHandler?.("r")
    })
    expect(useMusicStore.getState().repeat).toBe("once")
    act(() => {
      terminal.dataHandler?.("s")
    })
    expect(useMusicStore.getState().shuffle).toBe(true)

    expect(
      useTerminalStore.getState().sessions["term-controls"]?.transcript
    ).toBe(transcript)
    expect(
      useTerminalStore.getState().sessions["term-controls"]?.activeTui
    ).toBe("spectrum")

    act(() => {
      terminal.dataHandler?.("q")
    })
    expect(
      useTerminalStore.getState().sessions["term-controls"]?.activeTui
    ).toBeNull()
    unmount()
  })

  it("attaches the TUI analyzer to active Music playback", () => {
    mockFonts()
    mockResizeObserver()
    const track = TRACKS[0]
    const graph = { context: {} as AudioContext, source: {} as AudioNode }
    engineMock.getAudioGraph.mockReturnValue(graph)
    useMusicStore.setState({
      active: true,
      currentId: track.id,
      queue: [track.id],
    })
    useMusicPlaybackStore.setState({
      status: "playing",
      currentTime: 12,
      duration: track.duration,
    })

    const { unmount } = render(
      <Host
        windowId="term-music"
        username={USER.username}
        focused={false}
        onEffect={vi.fn()}
      />
    )
    const terminal = xtermMock.terminals[0]
    const writesBefore = terminal.write.mock.calls.length

    act(() => {
      terminal.dataHandler?.("spectrum\r")
    })
    const output = terminal.write.mock.calls
      .slice(writesBefore)
      .map((call) => call[0] as string)
      .join("")
    expect(engineMock.getAudioGraph).toHaveBeenCalled()
    expect(audioMotionMock.AudioMotionAnalyzer).toHaveBeenCalledTimes(1)
    expect(output).toContain("PLAYING")
    expect(output).toContain(track.title)

    const instance = audioMotionMock.instances[0]
    act(() => {
      instance?.options.onCanvasDraw?.(instance)
    })
    expect(engineMock.getGain).toHaveBeenCalled()

    act(() => {
      useMusicPlaybackStore.setState({ status: "paused" })
    })
    expect(
      terminal.write.mock.calls.some((call) =>
        (call[0] as string).includes("PAUSED")
      )
    ).toBe(true)

    unmount()
    expect(instance?.destroy).toHaveBeenCalled()
  })
})
