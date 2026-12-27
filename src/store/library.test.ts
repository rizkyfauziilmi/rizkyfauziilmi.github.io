import { READING_BOOKS } from "@/lib/library/books"
import { createInitialLibraryState, useLibraryStore } from "@/store/library"

const initialSelectedId = READING_BOOKS[0].id
const atomicHabitsId = "53091838-atomic-habits"
const hujanId = "28446637-hujan"
const kitabTauhidId = "25545511-kitab-tauhid"
const firstWindow = "window-1"
const secondWindow = "window-2"

function session(windowId = firstWindow) {
  return useLibraryStore.getState().sessions[windowId]
}

describe("useLibraryStore", () => {
  it("creates an initial session per window and reuses it", () => {
    expect(useLibraryStore.getState().sessions).toEqual({})
    expect(createInitialLibraryState()).toMatchObject({
      shelf: "all",
      query: "",
      sort: "added",
      layout: "grid",
      selectedId: initialSelectedId,
      compactPane: "catalog",
    })

    const created = useLibraryStore.getState().ensureSession(firstWindow)

    expect(created).toMatchObject({
      shelf: "all",
      query: "",
      sort: "added",
      layout: "grid",
      selectedId: initialSelectedId,
      compactPane: "catalog",
    })
    expect(useLibraryStore.getState().ensureSession(firstWindow)).toBe(created)
    expect(session()).toBe(created)
  })

  it("keeps session state independent between windows", () => {
    useLibraryStore.getState().ensureSession(firstWindow)
    useLibraryStore.getState().ensureSession(secondWindow)

    useLibraryStore.getState().selectShelf(firstWindow, "reading")
    useLibraryStore.getState().updateQuery(firstWindow, "atomic")
    useLibraryStore.getState().setSort(firstWindow, "year")
    useLibraryStore.getState().setLayout(firstWindow, "list")
    useLibraryStore.getState().selectBook(firstWindow, atomicHabitsId)

    expect(session(firstWindow)).toMatchObject({
      shelf: "reading",
      query: "atomic",
      sort: "year",
      layout: "list",
      selectedId: atomicHabitsId,
      compactPane: "detail",
    })
    expect(session(secondWindow)).toMatchObject({
      shelf: "all",
      query: "",
      sort: "added",
      layout: "grid",
      selectedId: initialSelectedId,
      compactPane: "catalog",
    })
  })

  it("switches shelves, resets search and pane, and selects the first sorted match", () => {
    const store = useLibraryStore.getState()
    store.ensureSession(firstWindow)
    store.setSort(firstWindow, "year")
    store.updateQuery(firstWindow, "atomic")
    store.selectBook(firstWindow, atomicHabitsId)

    useLibraryStore.getState().selectShelf(firstWindow, "reading")

    expect(session()).toMatchObject({
      shelf: "reading",
      query: "",
      sort: "year",
      selectedId: kitabTauhidId,
      compactPane: "catalog",
    })
  })

  it("updates search while keeping a visible selection or falling back", () => {
    useLibraryStore.getState().ensureSession(firstWindow)
    const store = useLibraryStore.getState()
    store.updateQuery(firstWindow, "hail")
    expect(session()).toMatchObject({
      query: "hail",
      selectedId: initialSelectedId,
    })

    useLibraryStore.getState().updateQuery(firstWindow, "hujan")
    expect(session()).toMatchObject({
      query: "hujan",
      selectedId: hujanId,
    })

    useLibraryStore.getState().updateQuery(firstWindow, "zzzz")
    expect(session()).toMatchObject({
      query: "zzzz",
      selectedId: null,
    })

    useLibraryStore.getState().updateQuery(firstWindow, "")
    expect(session()).toMatchObject({
      query: "",
      selectedId: initialSelectedId,
    })
  })

  it("changes sort order and layout without changing the selection", () => {
    useLibraryStore.getState().ensureSession(firstWindow)
    useLibraryStore.getState().selectBook(firstWindow, atomicHabitsId)
    useLibraryStore.getState().setSort(firstWindow, "title")
    useLibraryStore.getState().setLayout(firstWindow, "list")

    expect(session()).toMatchObject({
      sort: "title",
      layout: "list",
      selectedId: atomicHabitsId,
      compactPane: "detail",
    })
  })

  it("selects books into the detail pane and returns to the catalog", () => {
    useLibraryStore.getState().ensureSession(firstWindow)
    useLibraryStore.getState().selectBook(firstWindow, atomicHabitsId)
    expect(session()).toMatchObject({
      selectedId: atomicHabitsId,
      compactPane: "detail",
    })

    useLibraryStore.getState().setCompactPane(firstWindow, "catalog")
    expect(session()).toMatchObject({
      selectedId: atomicHabitsId,
      compactPane: "catalog",
    })
  })

  it("ignores actions for windows without a session", () => {
    const store = useLibraryStore.getState()
    store.selectShelf("missing", "reading")
    store.updateQuery("missing", "hujan")
    store.setSort("missing", "title")
    store.setLayout("missing", "list")
    store.selectBook("missing", atomicHabitsId)
    store.setCompactPane("missing", "detail")

    expect(useLibraryStore.getState().sessions).toEqual({})
  })

  it("removes sessions when windows close and ignores unknown ids", () => {
    useLibraryStore.getState().ensureSession(firstWindow)
    useLibraryStore.getState().ensureSession(secondWindow)

    useLibraryStore.getState().removeSessions([])
    expect(Object.keys(useLibraryStore.getState().sessions)).toHaveLength(2)

    useLibraryStore.getState().removeSessions(["missing"])
    expect(Object.keys(useLibraryStore.getState().sessions)).toHaveLength(2)

    useLibraryStore.getState().removeSessions([firstWindow])
    expect(session(firstWindow)).toBeUndefined()
    expect(session(secondWindow)).toBeDefined()
  })

  it("resets every library window session", () => {
    useLibraryStore.getState().ensureSession(firstWindow)
    useLibraryStore.getState().ensureSession(secondWindow)
    useLibraryStore.getState().selectShelf(firstWindow, "finished")
    useLibraryStore.getState().updateQuery(secondWindow, "atomic")
    useLibraryStore.getState().setLayout(secondWindow, "list")
    useLibraryStore.getState().selectBook(secondWindow, atomicHabitsId)

    useLibraryStore.getState().reset()

    expect(useLibraryStore.getState().sessions).toEqual({})
  })

  it("persists only the Library window sessions", () => {
    useLibraryStore.getState().ensureSession(firstWindow)
    useLibraryStore.getState().selectShelf(firstWindow, "finished")
    useLibraryStore.getState().updateQuery(firstWindow, "atomic")
    useLibraryStore.getState().setLayout(firstWindow, "list")
    const partialize = useLibraryStore.persist.getOptions().partialize
    const persisted = partialize?.(useLibraryStore.getState())

    expect(persisted).toEqual({
      sessions: {
        [firstWindow]: {
          shelf: "finished",
          query: "atomic",
          sort: "added",
          layout: "list",
          selectedId: atomicHabitsId,
          compactPane: "catalog",
        },
      },
    })
    expect(persisted).not.toHaveProperty("ensureSession")
    expect(persisted?.sessions[firstWindow]).not.toHaveProperty("selectShelf")
  })

  it("normalizes malformed persisted sessions and keeps valid ones", () => {
    const migrate = useLibraryStore.persist.getOptions().migrate
    const migrated = migrate?.(
      {
        sessions: {
          "window-1": {
            shelf: "reading",
            query: "atomic",
            sort: "title",
            layout: "list",
            selectedId: atomicHabitsId,
            compactPane: "detail",
          },
          "window-2": {
            shelf: "bogus",
            query: 42,
            sort: "bogus",
            layout: "bogus",
            selectedId: 7,
            compactPane: "bogus",
          },
          "window-3": null,
        },
      },
      0
    )

    expect(migrated).toEqual({
      sessions: {
        "window-1": {
          shelf: "reading",
          query: "atomic",
          sort: "title",
          layout: "list",
          selectedId: atomicHabitsId,
          compactPane: "detail",
        },
        "window-2": {
          shelf: "all",
          query: "",
          sort: "added",
          layout: "grid",
          selectedId: initialSelectedId,
          compactPane: "catalog",
        },
      },
    })
  })

  it("preserves a null selection and handles non-record persisted state", () => {
    const options = useLibraryStore.persist.getOptions()
    expect(options.migrate?.(null, 0)).toEqual({ sessions: {} })
    const migrated = options.migrate?.(
      {
        sessions: {
          "window-1": {
            shelf: "reading",
            query: "atomic",
            sort: "title",
            layout: "list",
            selectedId: null,
            compactPane: "detail",
          },
          "window-2": "invalid",
        },
      },
      0
    )
    expect(migrated).toEqual({
      sessions: {
        "window-1": {
          shelf: "reading",
          query: "atomic",
          sort: "title",
          layout: "list",
          selectedId: null,
          compactPane: "detail",
        },
      },
    })

    expect(options.merge?.(null, useLibraryStore.getState()).sessions).toEqual(
      {}
    )
    const merged = options.merge?.(
      { sessions: { "window-1": { shelf: "finished" } } },
      useLibraryStore.getState()
    )
    expect(merged?.sessions["window-1"]).toMatchObject({
      shelf: "finished",
      selectedId: initialSelectedId,
    })
  })
})
