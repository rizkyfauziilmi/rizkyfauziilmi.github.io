import { createInitialEditorSession } from "@/lib/code/session"
import { useEditorStore } from "@/store/editor"

describe("useEditorStore", () => {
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

  it("forces persisted sessions to active README on migration", () => {
    const migrate = useEditorStore.persist.getOptions().migrate
    const legacy = {
      ...createInitialEditorSession(),
      openFiles: ["skills/frontend.json", "profile.ts"],
      activeFileId: "profile.ts",
      terminalOpen: true,
    }
    const migrated = migrate?.(
      {
        sessions: {
          "window-1": legacy,
          "window-2": {
            ...legacy,
            openFiles: ["README.md", "profile.ts"],
          },
          "window-3": null,
          "window-4": { openFiles: "bad" },
        },
      },
      0
    )

    expect(migrated).toEqual({
      sessions: {
        "window-1": {
          ...legacy,
          openFiles: ["README.md", "skills/frontend.json", "profile.ts"],
          activeFileId: "README.md",
        },
        "window-2": {
          ...legacy,
          openFiles: ["README.md", "profile.ts"],
          activeFileId: "README.md",
        },
      },
    })
    expect(migrate?.(null, 0)).toEqual({ sessions: {} })
    expect(
      migrate?.(
        { sessions: "bad" } as unknown as Parameters<typeof migrate>[0],
        0
      )
    ).toEqual({ sessions: {} })
  })

  it("normalizes existing persisted sessions when ensured", () => {
    useEditorStore.setState({
      sessions: {
        "window-1": {
          ...createInitialEditorSession(),
          openFiles: ["README.md", "missing.ts", "README.md"],
        },
      },
    })

    const normalized = useEditorStore.getState().ensureSession("window-1")

    expect(normalized.openFiles).toEqual(["README.md"])
    expect(useEditorStore.getState().sessions["window-1"]).toEqual(normalized)
    expect(useEditorStore.getState().ensureSession("window-1")).toBe(normalized)
  })

  it("creates sessions on demand when opening files", () => {
    const store = useEditorStore.getState()

    store.openFile("window-1", "profile.ts")
    const before = useEditorStore.getState().sessions["window-1"]
    expect(before).toMatchObject({
      activeFileId: "profile.ts",
      openFiles: ["README.md", "skills/frontend.json", "profile.ts"],
    })

    store.openFile("window-1", "profile.ts")
    expect(useEditorStore.getState().sessions["window-1"]).toBe(before)

    store.openFile("window-2", "missing.ts")
    expect(useEditorStore.getState().sessions["window-2"]).toEqual(
      createInitialEditorSession()
    )

    useEditorStore.setState({
      sessions: {
        "window-3": {
          ...createInitialEditorSession(),
          openFiles: ["README.md", "missing.ts", "README.md"],
        },
      },
    })
    store.openFile("window-3", "missing.ts")
    expect(useEditorStore.getState().sessions["window-3"].openFiles).toEqual([
      "README.md",
    ])
  })

  it("ignores actions for missing windows and no-op updates", () => {
    const store = useEditorStore.getState()

    store.closeFile("missing", "README.md")
    store.selectFile("missing", "README.md")
    store.toggleFolder("missing", "skills")
    store.setTerminalOpen("missing", true)
    store.addTerminal("missing")
    store.selectTerminal("missing", "terminal-1")
    store.closeTerminal("missing", "terminal-1")
    store.toggleTerminalSplit("missing", "horizontal")
    store.resizeTerminalSplit("missing", "horizontal", { "terminal-1": 20 })
    store.setPanelSize("missing", "explorer", 30)
    store.removeSessions([])
    store.removeSessions(["missing"])
    expect(useEditorStore.getState().sessions).toEqual({})

    store.ensureSession("window-1")
    const before = useEditorStore.getState().sessions["window-1"]
    store.closeFile("window-1", "missing.ts")
    store.selectFile("window-1", before.activeFileId ?? "README.md")
    store.toggleFolder("window-1", "missing")
    store.resizeTerminalSplit("window-1", "horizontal", {})
    expect(useEditorStore.getState().sessions["window-1"]).toBe(before)
  })
})
