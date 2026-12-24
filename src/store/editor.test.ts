import { beforeEach, describe, expect, it } from "vitest"

import { createInitialEditorSession } from "@/lib/code/session"
import { useEditorStore } from "@/store/editor"

describe("useEditorStore", () => {
  beforeEach(() => {
    useEditorStore.setState({ sessions: {} })
  })

  it("creates a default session per window", () => {
    const session = useEditorStore.getState().ensureSession("window-1")

    expect(session).toEqual(createInitialEditorSession())
    expect(useEditorStore.getState().sessions["window-1"]).toEqual(session)
    expect(useEditorStore.getState().ensureSession("window-1")).toBe(session)
  })

  it("opens, selects, closes files, and toggles folders per window", () => {
    const store = useEditorStore.getState()
    store.ensureSession("window-1")
    store.ensureSession("window-2")

    store.openFile("window-1", "profile.ts")
    expect(useEditorStore.getState().sessions["window-1"]).toMatchObject({
      activeFileId: "profile.ts",
      openFiles: ["README.md", "skills/frontend.json", "profile.ts"],
    })
    expect(
      useEditorStore.getState().sessions["window-2"].openFiles
    ).not.toContain("profile.ts")

    store.selectFile("window-1", "README.md")
    expect(useEditorStore.getState().sessions["window-1"].activeFileId).toBe(
      "README.md"
    )

    store.toggleFolder("window-1", "skills")
    expect(
      useEditorStore.getState().sessions["window-1"].expandedFolders
    ).toEqual([])

    store.closeFile("window-1", "README.md")
    expect(useEditorStore.getState().sessions["window-1"]).toMatchObject({
      openFiles: ["skills/frontend.json", "profile.ts"],
      activeFileId: "skills/frontend.json",
    })
  })

  it("persists terminal open state and panel sizes per window", () => {
    const store = useEditorStore.getState()
    store.ensureSession("window-1")
    store.ensureSession("window-2")

    store.setTerminalOpen("window-1", true)
    store.setPanelSize("window-1", "explorer", 34)
    store.setPanelSize("window-1", "terminal", 41)

    expect(useEditorStore.getState().sessions["window-1"]).toMatchObject({
      terminalOpen: true,
      explorerSize: 34,
      terminalSize: 41,
    })
    expect(useEditorStore.getState().sessions["window-2"]).toMatchObject({
      terminalOpen: false,
      explorerSize: 26,
      terminalSize: 28,
    })
  })

  it("manages multiple terminals and split orientation per window", () => {
    const store = useEditorStore.getState()
    store.ensureSession("window-1")
    store.ensureSession("window-2")
    store.setTerminalOpen("window-1", true)

    store.addTerminal("window-1")
    store.toggleTerminalSplit("window-1", "vertical")
    expect(useEditorStore.getState().sessions["window-1"]).toMatchObject({
      terminalOpen: true,
      terminals: ["terminal-1", "terminal-2"],
      activeTerminalId: "terminal-2",
      terminalSplit: "vertical",
    })
    expect(useEditorStore.getState().sessions["window-2"].terminals).toEqual([
      "terminal-1",
    ])

    store.selectTerminal("window-1", "terminal-1")
    expect(
      useEditorStore.getState().sessions["window-1"].activeTerminalId
    ).toBe("terminal-1")

    store.closeTerminal("window-1", "terminal-1")
    expect(useEditorStore.getState().sessions["window-1"]).toMatchObject({
      terminals: ["terminal-2"],
      activeTerminalId: "terminal-2",
      terminalSplit: null,
    })
  })

  it("persists resized terminal split pane sizes per window", () => {
    const store = useEditorStore.getState()
    store.ensureSession("window-1")
    store.ensureSession("window-2")
    store.setTerminalOpen("window-1", true)
    store.toggleTerminalSplit("window-1", "horizontal")
    store.resizeTerminalSplit("window-1", "horizontal", {
      "terminal-1": 72,
      "terminal-2": 28,
    })

    expect(useEditorStore.getState().sessions["window-1"]).toMatchObject({
      terminalSplitSizes: {
        horizontal: { "terminal-1": 72, "terminal-2": 28 },
        vertical: {},
      },
    })
    expect(
      useEditorStore.getState().sessions["window-2"].terminalSplitSizes
    ).toEqual({
      horizontal: {},
      vertical: {},
    })
  })

  it("removes sessions for closed windows and resets on desktop reset", () => {
    const store = useEditorStore.getState()
    store.ensureSession("window-1")
    store.ensureSession("window-2")

    useEditorStore.getState().removeSessions(["window-1", "missing"])
    expect(Object.keys(useEditorStore.getState().sessions)).toEqual([
      "window-2",
    ])

    useEditorStore.getState().reset()
    expect(useEditorStore.getState().sessions).toEqual({})
  })

  it("persists only editor sessions", () => {
    useEditorStore.getState().ensureSession("window-1")
    const partialize = useEditorStore.persist.getOptions().partialize
    const persisted = partialize?.(useEditorStore.getState())

    expect(persisted).toEqual({
      sessions: { "window-1": createInitialEditorSession() },
    })
  })
})
