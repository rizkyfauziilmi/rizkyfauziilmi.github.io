import { HOME_PATH } from "@/lib/filesystem/filesystem"
import { useViewerStore } from "@/store/viewer"

const PDF_PATH = `${HOME_PATH}/Documents/cv.pdf`
const README_PATH = `${HOME_PATH}/README.md`
const firstWindow = "window-1"
const secondWindow = "window-2"

function session(windowId = firstWindow) {
  return useViewerStore.getState().sessions[windowId]
}

describe("useViewerStore", () => {
  it("creates and reuses a session with a canonical file path", () => {
    expect(useViewerStore.getState().sessions).toEqual({})

    const created = useViewerStore
      .getState()
      .ensureSession(firstWindow, "~/documents/CV.PDF")
    expect(created).toEqual({ path: PDF_PATH })
    expect(session()).toBe(created)
    expect(useViewerStore.getState().ensureSession(firstWindow)).toBe(created)
  })

  it("falls back to an unavailable state for missing, invalid, or directory paths", () => {
    expect(
      useViewerStore.getState().ensureSession(firstWindow, "/missing.pdf")
    ).toEqual({ path: null })
    expect(
      useViewerStore.getState().ensureSession(secondWindow, "~/Documents")
    ).toEqual({ path: null })

    useViewerStore.setState({
      sessions: {
        [firstWindow]: { path: "/missing.pdf" },
        [secondWindow]: { path: PDF_PATH },
      },
    })
    expect(useViewerStore.getState().ensureSession(firstWindow)).toEqual({
      path: null,
    })
    expect(session(firstWindow)).toEqual({ path: null })
    expect(useViewerStore.getState().ensureSession(secondWindow)).toEqual({
      path: PDF_PATH,
    })
    expect(
      useViewerStore.getState().ensureSession("window-3", undefined)
    ).toEqual({ path: null })
  })

  it("keeps file paths independent between windows", () => {
    const store = useViewerStore.getState()
    store.setFile(firstWindow, PDF_PATH)
    store.setFile(secondWindow, README_PATH)

    expect(session(firstWindow)).toEqual({ path: PDF_PATH })
    expect(session(secondWindow)).toEqual({ path: README_PATH })

    store.setFile(firstWindow, "/missing.pdf")
    expect(session(firstWindow)).toEqual({ path: null })
    expect(session(secondWindow)).toEqual({ path: README_PATH })
  })

  it("removes sessions when windows close and ignores unknown ids", () => {
    useViewerStore.getState().setFile(firstWindow, PDF_PATH)
    useViewerStore.getState().setFile(secondWindow, README_PATH)

    useViewerStore.getState().removeSessions([])
    expect(Object.keys(useViewerStore.getState().sessions)).toHaveLength(2)

    useViewerStore.getState().removeSessions(["missing"])
    expect(Object.keys(useViewerStore.getState().sessions)).toHaveLength(2)

    const stable = useViewerStore.getState().sessions
    useViewerStore.getState().removeSessions(["missing"])
    expect(useViewerStore.getState().sessions).toBe(stable)

    useViewerStore.getState().removeSessions([firstWindow])
    expect(session(firstWindow)).toBeUndefined()
    expect(session(secondWindow)).toBeDefined()
  })

  it("resets every viewer session", () => {
    useViewerStore.getState().setFile(firstWindow, PDF_PATH)
    useViewerStore.getState().setFile(secondWindow, README_PATH)

    useViewerStore.getState().reset()

    expect(useViewerStore.getState().sessions).toEqual({})
  })

  it("persists only viewer sessions", () => {
    useViewerStore.getState().setFile(firstWindow, PDF_PATH)
    const partialize = useViewerStore.persist.getOptions().partialize
    const persisted = partialize?.(useViewerStore.getState())

    expect(persisted).toEqual({
      sessions: { [firstWindow]: { path: PDF_PATH } },
    })
    expect(persisted).not.toHaveProperty("setFile")
  })

  it("normalizes persisted sessions and drops malformed ones", () => {
    const options = useViewerStore.persist.getOptions()
    const migrated = options.migrate?.(
      {
        sessions: {
          "window-1": { path: README_PATH },
          "window-2": { path: "/missing.pdf" },
          "window-3": { path: null },
          "window-4": { path: 42 },
          "window-5": null,
          "window-6": "invalid",
        },
      },
      0
    )

    expect(migrated).toEqual({
      sessions: {
        "window-1": { path: README_PATH },
        "window-2": { path: null },
        "window-3": { path: null },
      },
    })
    expect(options.migrate?.(null, 0)).toEqual({ sessions: {} })

    expect(options.merge?.(null, useViewerStore.getState()).sessions).toEqual(
      {}
    )
    const merged = options.merge?.(
      { sessions: { [firstWindow]: { path: PDF_PATH } } },
      useViewerStore.getState()
    )
    expect(merged?.sessions).toEqual({
      [firstWindow]: { path: PDF_PATH },
    })
  })
})
