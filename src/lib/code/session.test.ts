import {
  addEditorTerminal,
  closeEditorFile,
  closeEditorTerminal,
  codeTerminalSessionId,
  createInitialEditorSession,
  getEditorTerminalLabel,
  normalizeEditorSession,
  openEditorFile,
  resizeEditorPanel,
  resizeEditorTerminalSplit,
  resolveEditorTerminalSplitLayout,
  selectEditorFile,
  selectEditorTerminal,
  setEditorTerminalOpen,
  toggleEditorFolder,
  toggleEditorTerminalSplit,
  type EditorSession,
} from "@/lib/code/session"

describe("editor session helpers", () => {
  it("starts with README and the frontend skill file open", () => {
    const session = createInitialEditorSession()

    expect(session.openFiles).toEqual(["README.md", "skills/frontend.json"])
    expect(session.activeFileId).toBe("skills/frontend.json")
    expect(session.expandedFolders).toEqual(["skills"])
    expect(session.terminalOpen).toBe(false)
    expect(session.terminals).toEqual(["terminal-1"])
    expect(session.activeTerminalId).toBe("terminal-1")
    expect(session.nextTerminalNumber).toBe(2)
    expect(session.terminalSplit).toBeNull()
    expect(session.terminalSplitSizes).toEqual({ horizontal: {}, vertical: {} })
    expect(session.explorerSize).toBe(26)
    expect(session.terminalSize).toBe(28)
  })

  it("opens files once and activates the selected tab", () => {
    let session = createInitialEditorSession()
    session = openEditorFile(session, "profile.ts")
    expect(session.openFiles).toEqual([
      "README.md",
      "skills/frontend.json",
      "profile.ts",
    ])
    expect(session.activeFileId).toBe("profile.ts")

    const reopened = openEditorFile(session, "profile.ts")
    expect(reopened).toBe(session)

    const invalid = openEditorFile(session, "missing.ts")
    expect(invalid).toBe(session)

    session = selectEditorFile(session, "README.md")
    expect(session.activeFileId).toBe("README.md")
    expect(selectEditorFile(session, "skills/tools.md")).toBe(session)
  })

  it("selects the nearest remaining tab when closing the active file", () => {
    let session = openEditorFile(createInitialEditorSession(), "profile.ts")
    session = closeEditorFile(session, "profile.ts")
    expect(session.openFiles).toEqual(["README.md", "skills/frontend.json"])
    expect(session.activeFileId).toBe("skills/frontend.json")

    session = closeEditorFile(session, "README.md")
    expect(session.openFiles).toEqual(["skills/frontend.json"])
    expect(session.activeFileId).toBe("skills/frontend.json")

    session = closeEditorFile(session, "skills/frontend.json")
    expect(session.openFiles).toEqual([])
    expect(session.activeFileId).toBeNull()

    expect(closeEditorFile(session, "README.md")).toBe(session)
  })

  it("keeps the active tab when closing another tab", () => {
    const session = createInitialEditorSession()
    const next = closeEditorFile(session, "README.md")

    expect(next.openFiles).toEqual(["skills/frontend.json"])
    expect(next.activeFileId).toBe("skills/frontend.json")
  })

  it("toggles known folders and expands parent folders when opening files", () => {
    let session = toggleEditorFolder(createInitialEditorSession(), "skills")
    expect(session.expandedFolders).toEqual([])

    session = openEditorFile(session, "skills/backend.yaml")
    expect(session.expandedFolders).toEqual(["skills"])
    expect(toggleEditorFolder(session, "nope")).toBe(session)
  })

  it("normalizes stale and duplicate persisted paths", () => {
    const normalized = normalizeEditorSession({
      openFiles: ["README.md", "README.md", "missing.ts"],
      activeFileId: "skills/frontend.json",
      expandedFolders: ["skills", "skills", "missing"],
      terminalOpen: true,
      explorerSize: 35,
      terminalSize: 45,
    } as unknown as EditorSession)

    expect(normalized).toEqual({
      openFiles: ["README.md"],
      activeFileId: "README.md",
      expandedFolders: ["skills"],
      terminalOpen: true,
      terminals: ["terminal-1"],
      activeTerminalId: "terminal-1",
      nextTerminalNumber: 2,
      terminalSplit: null,
      terminalSplitSizes: { horizontal: {}, vertical: {} },
      explorerSize: 35,
      terminalSize: 45,
    })
  })

  it("backfills and clamps legacy persisted sessions", () => {
    const legacy = {
      openFiles: ["README.md"],
      activeFileId: "README.md",
      expandedFolders: [],
    } as unknown as EditorSession

    expect(normalizeEditorSession(legacy)).toEqual({
      openFiles: ["README.md"],
      activeFileId: "README.md",
      expandedFolders: [],
      terminalOpen: false,
      terminals: ["terminal-1"],
      activeTerminalId: "terminal-1",
      nextTerminalNumber: 2,
      terminalSplit: null,
      terminalSplitSizes: { horizontal: {}, vertical: {} },
      explorerSize: 26,
      terminalSize: 28,
    })

    expect(
      normalizeEditorSession({
        ...createInitialEditorSession(),
        explorerSize: 5,
        terminalSize: 95,
      })
    ).toMatchObject({ explorerSize: 18, terminalSize: 70 })
  })

  it("normalizes terminal lists, active pane, and split state", () => {
    const normalized = normalizeEditorSession({
      ...createInitialEditorSession(),
      terminalOpen: true,
      terminals: [
        "terminal-1",
        "terminal-1",
        "terminal-3",
        "bad-id",
      ] as string[],
      activeTerminalId: "missing",
      nextTerminalNumber: 2,
      terminalSplit: "horizontal",
    })

    expect(normalized).toMatchObject({
      terminals: ["terminal-1", "terminal-3"],
      activeTerminalId: "terminal-1",
      nextTerminalNumber: 4,
      terminalSplit: "horizontal",
    })

    expect(
      normalizeEditorSession({
        ...createInitialEditorSession(),
        terminals: ["terminal-2"],
        activeTerminalId: "terminal-2",
        terminalSplit: "vertical",
      })
    ).toMatchObject({
      terminals: ["terminal-2"],
      activeTerminalId: "terminal-2",
      nextTerminalNumber: 3,
      terminalSplit: null,
    })

    expect(
      normalizeEditorSession({
        ...createInitialEditorSession(),
        terminalOpen: true,
        terminals: [],
        activeTerminalId: null,
        nextTerminalNumber: 4,
      })
    ).toMatchObject({
      terminalOpen: true,
      terminals: ["terminal-4"],
      activeTerminalId: "terminal-4",
      nextTerminalNumber: 5,
    })
  })

  it("updates terminal visibility and clamps resized panel sizes", () => {
    const session = createInitialEditorSession()
    const opened = setEditorTerminalOpen(session, true)

    expect(opened.terminalOpen).toBe(true)
    expect(setEditorTerminalOpen(opened, true)).toBe(opened)
    expect(setEditorTerminalOpen(opened, false).terminalOpen).toBe(false)

    expect(resizeEditorPanel(session, "explorer", 35).explorerSize).toBe(35)
    expect(resizeEditorPanel(session, "explorer", 5).explorerSize).toBe(18)
    expect(resizeEditorPanel(session, "explorer", 99).explorerSize).toBe(42)
    expect(resizeEditorPanel(session, "terminal", 45).terminalSize).toBe(45)
    expect(resizeEditorPanel(session, "terminal", 5).terminalSize).toBe(15)
    expect(resizeEditorPanel(session, "terminal", 99).terminalSize).toBe(70)
    expect(resizeEditorPanel(session, "terminal", 28)).toBe(session)
  })

  it("adds, selects, and closes multiple terminals and split layouts", () => {
    let session = setEditorTerminalOpen(createInitialEditorSession(), true)

    session = addEditorTerminal(session)
    expect(session).toMatchObject({
      terminalOpen: true,
      terminals: ["terminal-1", "terminal-2"],
      activeTerminalId: "terminal-2",
      nextTerminalNumber: 3,
      terminalSplit: null,
    })

    expect(selectEditorTerminal(session, "terminal-1").activeTerminalId).toBe(
      "terminal-1"
    )
    expect(selectEditorTerminal(session, "missing")).toBe(session)

    const split = toggleEditorTerminalSplit(session, "horizontal")
    expect(split.terminalSplit).toBe("horizontal")
    expect(toggleEditorTerminalSplit(split, "vertical").terminalSplit).toBe(
      "vertical"
    )
    expect(toggleEditorTerminalSplit(split, "horizontal").terminalSplit).toBe(
      null
    )

    const splitFromSingle = toggleEditorTerminalSplit(
      setEditorTerminalOpen(createInitialEditorSession(), true),
      "vertical"
    )
    expect(splitFromSingle).toMatchObject({
      terminalOpen: true,
      terminals: ["terminal-1", "terminal-2"],
      activeTerminalId: "terminal-2",
      terminalSplit: "vertical",
    })

    const closed = closeEditorTerminal(split, "terminal-1")
    expect(closed).toMatchObject({
      terminals: ["terminal-2"],
      activeTerminalId: "terminal-2",
      terminalSplit: null,
    })

    const empty = closeEditorTerminal(closed, "terminal-2")
    expect(empty).toMatchObject({
      terminalOpen: false,
      terminals: [],
      activeTerminalId: null,
      nextTerminalNumber: 3,
    })

    const reopened = setEditorTerminalOpen(empty, true)
    expect(reopened).toMatchObject({
      terminalOpen: true,
      terminals: ["terminal-3"],
      activeTerminalId: "terminal-3",
      nextTerminalNumber: 4,
    })
  })

  it("maps terminal panes to unique store keys and labels", () => {
    expect(codeTerminalSessionId("window-1", "terminal-1")).toBe("window-1")
    expect(codeTerminalSessionId("window-1", "terminal-2")).toBe(
      "window-1:terminal-2"
    )
    expect(getEditorTerminalLabel("terminal-1")).toBe("Terminal 1")
    expect(getEditorTerminalLabel("terminal-12")).toBe("Terminal 12")
  })

  it("persists split pane sizes per orientation and drops closed panes", () => {
    let session = toggleEditorTerminalSplit(
      setEditorTerminalOpen(createInitialEditorSession(), true),
      "horizontal"
    )
    session = resizeEditorTerminalSplit(session, "horizontal", {
      "terminal-1": 65,
      "terminal-2": 35,
      missing: 20,
    })

    expect(session.terminalSplitSizes).toEqual({
      horizontal: { "terminal-1": 65, "terminal-2": 35 },
      vertical: {},
    })
    expect(
      resizeEditorTerminalSplit(session, "horizontal", {
        "terminal-1": 65,
        "terminal-2": 35,
      })
    ).toBe(session)

    session = toggleEditorTerminalSplit(session, "vertical")
    session = resizeEditorTerminalSplit(session, "vertical", {
      "terminal-1": 20,
      "terminal-2": 80,
    })
    expect(session.terminalSplitSizes).toEqual({
      horizontal: { "terminal-1": 65, "terminal-2": 35 },
      vertical: { "terminal-1": 20, "terminal-2": 80 },
    })

    const closed = closeEditorTerminal(session, "terminal-1")
    expect(closed.terminalSplitSizes).toEqual({
      horizontal: { "terminal-2": 35 },
      vertical: { "terminal-2": 80 },
    })

    const normalized = normalizeEditorSession({
      ...session,
      terminals: ["terminal-2"],
      activeTerminalId: "terminal-2",
      terminalSplit: null,
      terminalSplitSizes: {
        horizontal: { "terminal-1": 65, "terminal-2": 35, stale: 10 },
        vertical: { "terminal-2": 80 },
      } as EditorSession["terminalSplitSizes"],
    })
    expect(normalized.terminalSplitSizes).toEqual({
      horizontal: { "terminal-2": 35 },
      vertical: { "terminal-2": 80 },
    })
  })

  it("resolves complete split layouts from stored sizes", () => {
    const stored = {
      horizontal: { "terminal-1": 70, "terminal-2": 30 },
      vertical: {},
    }

    expect(
      resolveEditorTerminalSplitLayout(stored, "horizontal", [
        "terminal-1",
        "terminal-2",
      ])
    ).toEqual({ "terminal-1": 70, "terminal-2": 30 })
    expect(
      resolveEditorTerminalSplitLayout(stored, "vertical", [
        "terminal-1",
        "terminal-2",
      ])
    ).toEqual({ "terminal-1": 50, "terminal-2": 50 })

    const added = resolveEditorTerminalSplitLayout(stored, "horizontal", [
      "terminal-1",
      "terminal-2",
      "terminal-3",
    ])
    expect(added["terminal-1"]).toBeCloseTo(46.67, 1)
    expect(added["terminal-2"]).toBeCloseTo(20, 1)
    expect(added["terminal-3"]).toBeCloseTo(33.33, 1)
    expect(
      Object.values(added).reduce((sum, size) => sum + size, 0)
    ).toBeCloseTo(100, 5)
    expect(resolveEditorTerminalSplitLayout(stored, "horizontal", [])).toEqual(
      {}
    )
  })

  it("handles empty sessions, invalid split sizes, and missing split maps", () => {
    const base = createInitialEditorSession()
    const empty = normalizeEditorSession({
      ...base,
      openFiles: [],
      activeFileId: "README.md",
      terminals: [],
      activeTerminalId: "terminal-1",
      terminalOpen: false,
      nextTerminalNumber: 0,
      terminalSplit: "horizontal",
      terminalSplitSizes:
        undefined as unknown as EditorSession["terminalSplitSizes"],
    })

    expect(empty).toMatchObject({
      openFiles: [],
      activeFileId: null,
      terminals: [],
      activeTerminalId: null,
      terminalOpen: false,
      nextTerminalNumber: 1,
      terminalSplit: null,
      terminalSplitSizes: { horizontal: {}, vertical: {} },
    })

    const missingMaps = normalizeEditorSession({
      ...base,
      terminals: ["terminal-1", "terminal-2"],
      activeTerminalId: "terminal-2",
      terminalSplit: "horizontal",
      terminalSplitSizes: {
        horizontal: undefined,
        vertical: {},
      } as unknown as EditorSession["terminalSplitSizes"],
    })

    expect(missingMaps.terminalSplitSizes).toEqual({
      horizontal: {},
      vertical: {},
    })

    const cleaned = normalizeEditorSession({
      ...base,
      terminals: ["terminal-1", "terminal-2", "terminal-3"],
      activeTerminalId: "terminal-3",
      terminalSplit: "horizontal",
      terminalSplitSizes: {
        horizontal: {
          "terminal-1": 0.4,
          "terminal-2": 120.555,
          "terminal-3": "bad",
          stale: 10,
        },
        vertical: undefined,
      } as unknown as EditorSession["terminalSplitSizes"],
    })

    expect(cleaned.terminalSplitSizes).toEqual({
      horizontal: { "terminal-1": 1, "terminal-2": 99 },
      vertical: {},
    })

    let split = toggleEditorTerminalSplit(base, "vertical")
    split = resizeEditorTerminalSplit(split, "vertical", {
      "terminal-1": Number.NaN,
      "terminal-2": 20,
    })
    expect(split.terminalSplitSizes.vertical).toEqual({ "terminal-2": 20 })
  })

  it("cleans up split sizes only for orientations that reference a terminal", () => {
    let session = setEditorTerminalOpen(createInitialEditorSession(), true)
    session = addEditorTerminal(session)
    session = addEditorTerminal(session)
    session = toggleEditorTerminalSplit(session, "horizontal")
    session = resizeEditorTerminalSplit(session, "horizontal", {
      "terminal-1": 70,
      "terminal-2": 30,
    })

    const withoutThird = closeEditorTerminal(session, "terminal-3")
    expect(withoutThird).toMatchObject({
      terminals: ["terminal-1", "terminal-2"],
      activeTerminalId: "terminal-2",
      terminalSplit: "horizontal",
      terminalSplitSizes: {
        horizontal: { "terminal-1": 70, "terminal-2": 30 },
        vertical: {},
      },
    })

    const withoutMissingSize = closeEditorTerminal(withoutThird, "terminal-1")
    expect(withoutMissingSize).toMatchObject({
      terminals: ["terminal-2"],
      activeTerminalId: "terminal-2",
      terminalSplit: null,
      terminalSplitSizes: {
        horizontal: { "terminal-2": 30 },
        vertical: {},
      },
    })
  })

  it("adds a terminal from a closed panel and ignores invalid terminal actions", () => {
    const initial = createInitialEditorSession()

    expect(setEditorTerminalOpen(initial, false)).toBe(initial)
    const added = addEditorTerminal(initial)
    expect(added).toMatchObject({
      terminalOpen: true,
      terminals: ["terminal-1", "terminal-2"],
      activeTerminalId: "terminal-2",
      nextTerminalNumber: 3,
    })
    expect(closeEditorTerminal(added, "missing")).toBe(added)
    expect(resizeEditorPanel(initial, "explorer", 26)).toBe(initial)
    expect(getEditorTerminalLabel("custom-pane")).toBe("custom-pane")
  })

  it("re-expands a collapsed explorer folder", () => {
    const initial = createInitialEditorSession()
    const collapsed = toggleEditorFolder(initial, "skills")
    expect(collapsed.expandedFolders).toEqual([])
    expect(toggleEditorFolder(collapsed, "skills").expandedFolders).toEqual([
      "skills",
    ])
  })

  it("treats missing persisted split size maps as changed", () => {
    const initial = createInitialEditorSession()
    const normalized = normalizeEditorSession({
      ...initial,
      terminalSplitSizes:
        undefined as unknown as EditorSession["terminalSplitSizes"],
    })
    expect(normalized.terminalSplitSizes).toEqual({
      horizontal: {},
      vertical: {},
    })
    expect(normalized).not.toBe(initial)

    const resized = resizeEditorTerminalSplit(
      {
        ...initial,
        terminalSplitSizes: {
          horizontal: undefined,
          vertical: {},
        },
      } as unknown as EditorSession,
      "horizontal",
      { "terminal-1": 40 }
    )
    expect(resized.terminalSplitSizes.horizontal).toEqual({
      "terminal-1": 40,
    })
  })
})
