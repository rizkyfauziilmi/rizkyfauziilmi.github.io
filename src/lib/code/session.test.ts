import { describe, expect, it } from "vitest"

import {
  closeEditorFile,
  createInitialEditorSession,
  normalizeEditorSession,
  openEditorFile,
  resizeEditorPanel,
  selectEditorFile,
  setEditorTerminalOpen,
  toggleEditorFolder,
  type EditorSession,
} from "@/lib/code/session"

describe("editor session helpers", () => {
  it("starts with README and the frontend skill file open", () => {
    const session = createInitialEditorSession()

    expect(session.openFiles).toEqual(["README.md", "skills/frontend.json"])
    expect(session.activeFileId).toBe("skills/frontend.json")
    expect(session.expandedFolders).toEqual(["skills"])
    expect(session.terminalOpen).toBe(false)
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
    })

    expect(normalized).toEqual({
      openFiles: ["README.md"],
      activeFileId: "README.md",
      expandedFolders: ["skills"],
      terminalOpen: true,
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
})
