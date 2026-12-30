import { HOME_PATH } from "@/lib/filesystem/filesystem"
import { useFinderStore } from "@/store/finder"

const DOCS = `${HOME_PATH}/Documents`
const SKILLS = `${HOME_PATH}/skills`
const README = `${HOME_PATH}/README.md`
const firstWindow = "window-1"
const secondWindow = "window-2"

function session(windowId = firstWindow) {
  return useFinderStore.getState().sessions[windowId]
}

describe("useFinderStore", () => {
  it("creates and reuses sessions with canonical directories", () => {
    const store = useFinderStore.getState()
    expect(store.sessions).toEqual({})

    const created = store.ensureSession(firstWindow)
    expect(created).toEqual({
      path: HOME_PATH,
      history: [HOME_PATH],
      historyIndex: 0,
      selection: null,
      viewMode: "grid",
    })
    expect(store.ensureSession(firstWindow)).toBe(created)
    expect(store.ensureSession(secondWindow, "~/documents")).toMatchObject({
      path: DOCS,
      history: [DOCS],
    })
    expect(store.ensureSession("window-3", "/missing")).toMatchObject({
      path: HOME_PATH,
    })
    expect(store.ensureSession("window-4", "README.md")).toMatchObject({
      path: HOME_PATH,
    })
  })

  it("normalizes corrupted active sessions when ensuring them", () => {
    useFinderStore.setState({
      sessions: {
        [firstWindow]: {
          path: "/missing",
          history: ["/missing"],
          historyIndex: 4,
          selection: "bad",
          viewMode: "list",
        },
      },
    })
    expect(useFinderStore.getState().ensureSession(firstWindow)).toEqual({
      path: HOME_PATH,
      history: [HOME_PATH],
      historyIndex: 0,
      selection: null,
      viewMode: "list",
    })
    expect(session()).toMatchObject({
      path: HOME_PATH,
      history: [HOME_PATH],
      historyIndex: 0,
    })
  })

  it("navigates directories with history and resets selection", () => {
    const store = useFinderStore.getState()
    expect(store.navigate(firstWindow, DOCS)).toBe(false)

    store.ensureSession(firstWindow)
    expect(store.navigate(firstWindow, "/missing")).toBe(false)
    expect(store.navigate(firstWindow, README)).toBe(false)
    expect(store.navigate(firstWindow, "~/documents")).toBe(true)
    expect(session()).toEqual({
      path: DOCS,
      history: [HOME_PATH, DOCS],
      historyIndex: 1,
      selection: null,
      viewMode: "grid",
    })

    store.setSelection(firstWindow, `${DOCS}/cv.pdf`)
    expect(session()?.selection).toBe(`${DOCS}/cv.pdf`)
    store.navigate(firstWindow, DOCS)
    expect(session()?.selection).toBeNull()
    store.navigate(firstWindow, DOCS)

    store.navigate(firstWindow, "..")
    expect(session()).toMatchObject({
      path: HOME_PATH,
      history: [HOME_PATH, DOCS, HOME_PATH],
      historyIndex: 2,
    })
    store.navigate(firstWindow, "/etc")
    expect(session()).toMatchObject({
      path: "/etc",
      historyIndex: 3,
    })
  })

  it("walks back and forward and truncates forward history on new navigation", () => {
    const store = useFinderStore.getState()
    store.back(firstWindow)
    store.forward(firstWindow)

    store.ensureSession(firstWindow, DOCS)
    store.setViewMode(firstWindow, "list")
    store.navigate(firstWindow, SKILLS)
    store.setSelection(firstWindow, SKILLS)

    store.back(firstWindow)
    expect(session()).toMatchObject({
      path: DOCS,
      historyIndex: 0,
      selection: null,
    })
    store.back(firstWindow)
    expect(session()?.historyIndex).toBe(0)
    store.forward(firstWindow)
    expect(session()).toMatchObject({ path: SKILLS, historyIndex: 1 })
    store.forward(firstWindow)
    expect(session()?.historyIndex).toBe(1)

    store.back(firstWindow)
    store.navigate(firstWindow, HOME_PATH)
    expect(session()).toEqual({
      path: HOME_PATH,
      history: [DOCS, HOME_PATH],
      historyIndex: 1,
      selection: null,
      viewMode: "list",
    })
  })

  it("navigates to the parent directory and ignores unknown windows", () => {
    const store = useFinderStore.getState()
    store.up("missing")
    store.ensureSession(firstWindow, DOCS)
    store.up(firstWindow)
    expect(session()?.path).toBe(HOME_PATH)
    store.ensureSession(secondWindow, "/etc")
    store.up(secondWindow)
    expect(session(secondWindow)?.path).toBe("/")
    store.up(secondWindow)
    expect(session(secondWindow)?.path).toBe("/")
  })

  it("updates selection and view mode only with valid values", () => {
    const store = useFinderStore.getState()
    store.setSelection("missing", README)
    store.setSelection(firstWindow, README)
    store.setViewMode("missing", "list")

    store.ensureSession(firstWindow)
    store.setSelection(firstWindow, README)
    expect(session()?.selection).toBe(README)
    const stableSelection = useFinderStore.getState().sessions
    store.setSelection(firstWindow, README)
    expect(useFinderStore.getState().sessions).toBe(stableSelection)

    store.setSelection(firstWindow, "/missing")
    expect(session()?.selection).toBeNull()
    store.setSelection(firstWindow, null)

    store.setViewMode(firstWindow, "list")
    expect(session()?.viewMode).toBe("list")
    store.setViewMode(firstWindow, "list")
    expect(session()?.viewMode).toBe("list")
  })

  it("removes sessions when windows close and resets everything", () => {
    const store = useFinderStore.getState()
    store.ensureSession(firstWindow)
    store.ensureSession(secondWindow, DOCS)

    const stable = useFinderStore.getState().sessions
    store.removeSessions([])
    expect(useFinderStore.getState().sessions).toBe(stable)
    store.removeSessions(["missing"])
    expect(useFinderStore.getState().sessions).toBe(stable)

    store.removeSessions([firstWindow])
    expect(session(firstWindow)).toBeUndefined()
    expect(session(secondWindow)).toBeDefined()

    store.reset()
    expect(useFinderStore.getState().sessions).toEqual({})
  })

  it("persists only sessions and normalizes persisted data", () => {
    const store = useFinderStore.getState()
    store.ensureSession(firstWindow)
    const options = useFinderStore.persist.getOptions()
    const persisted = options.partialize?.(useFinderStore.getState())

    expect(persisted).toEqual({
      sessions: { [firstWindow]: session(firstWindow) },
    })
    expect(persisted).not.toHaveProperty("navigate")

    expect(options.migrate?.(null, 0)).toEqual({ sessions: {} })
    expect(options.migrate?.({ sessions: "bad" }, 0)).toEqual({ sessions: {} })

    const migrated = options.migrate?.(
      {
        sessions: {
          valid: {
            path: DOCS,
            history: [HOME_PATH, DOCS],
            historyIndex: 1,
            selection: `${DOCS}/cv.pdf`,
            viewMode: "list",
          },
          "invalid-entry": null,
          "invalid-path": { path: "/../bad", history: [], historyIndex: 0 },
          "not-array": { path: DOCS, history: "bad", historyIndex: "bad" },
          "bad-history": {
            path: DOCS,
            history: [HOME_PATH, "/missing", DOCS],
            historyIndex: 2,
          },
          "negative-index": {
            path: DOCS,
            history: [HOME_PATH, DOCS],
            historyIndex: -1,
          },
          "mismatched-index": {
            path: DOCS,
            history: [HOME_PATH, DOCS],
            historyIndex: 0,
          },
          "fractional-index": {
            path: HOME_PATH,
            history: [HOME_PATH],
            historyIndex: 1.5,
          },
          "non-string-selection": {
            path: HOME_PATH,
            history: [HOME_PATH],
            historyIndex: 0,
            selection: 42,
            viewMode: "grid",
          },
          "invalid-selection": {
            path: HOME_PATH,
            history: [HOME_PATH],
            historyIndex: 0,
            selection: "/missing",
            viewMode: "grid",
          },
        },
      },
      0
    )

    expect(migrated).toEqual({
      sessions: {
        valid: {
          path: DOCS,
          history: [HOME_PATH, DOCS],
          historyIndex: 1,
          selection: `${DOCS}/cv.pdf`,
          viewMode: "list",
        },
        "invalid-path": {
          path: HOME_PATH,
          history: [HOME_PATH],
          historyIndex: 0,
          selection: null,
          viewMode: "grid",
        },
        "not-array": {
          path: DOCS,
          history: [DOCS],
          historyIndex: 0,
          selection: null,
          viewMode: "grid",
        },
        "bad-history": {
          path: DOCS,
          history: [DOCS],
          historyIndex: 0,
          selection: null,
          viewMode: "grid",
        },
        "negative-index": {
          path: DOCS,
          history: [DOCS],
          historyIndex: 0,
          selection: null,
          viewMode: "grid",
        },
        "mismatched-index": {
          path: DOCS,
          history: [DOCS],
          historyIndex: 0,
          selection: null,
          viewMode: "grid",
        },
        "fractional-index": {
          path: HOME_PATH,
          history: [HOME_PATH],
          historyIndex: 0,
          selection: null,
          viewMode: "grid",
        },
        "non-string-selection": {
          path: HOME_PATH,
          history: [HOME_PATH],
          historyIndex: 0,
          selection: null,
          viewMode: "grid",
        },
        "invalid-selection": {
          path: HOME_PATH,
          history: [HOME_PATH],
          historyIndex: 0,
          selection: null,
          viewMode: "grid",
        },
      },
    })

    expect(options.merge?.(null, useFinderStore.getState()).sessions).toEqual(
      {}
    )
    const merged = options.merge?.(
      { sessions: { [firstWindow]: session(firstWindow) } },
      useFinderStore.getState()
    )
    expect(merged?.sessions).toEqual({
      [firstWindow]: session(firstWindow),
    })
  })
})
