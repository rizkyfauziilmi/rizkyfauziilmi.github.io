// @vitest-environment jsdom
import {
  createPersistStorage,
  resumePersistence,
  suspendPersistence,
} from "@/store/storage"

type TestState = { value: string }

describe("persisted storage guard", () => {
  const storage = createPersistStorage<TestState>()!
  const key = "storage-test"

  beforeEach(() => {
    window.localStorage.clear()
    resumePersistence()
  })

  afterEach(() => {
    resumePersistence()
    vi.unstubAllGlobals()
  })

  it("reads, writes, and removes JSON state", () => {
    storage.setItem(key, { state: { value: "a" }, version: 0 })
    expect(window.localStorage.getItem(key)).toBe(
      JSON.stringify({ state: { value: "a" }, version: 0 })
    )
    expect(storage.getItem(key)).toEqual({
      state: { value: "a" },
      version: 0,
    })

    storage.removeItem(key)
    expect(window.localStorage.getItem(key)).toBeNull()
  })

  it("ignores writes and removals while persistence is suspended", () => {
    storage.setItem(key, { state: { value: "before" }, version: 0 })
    suspendPersistence()

    storage.setItem(key, { state: { value: "after" }, version: 0 })
    storage.removeItem(key)

    expect(window.localStorage.getItem(key)).toBe(
      JSON.stringify({ state: { value: "before" }, version: 0 })
    )

    resumePersistence()
    storage.setItem(key, { state: { value: "resumed" }, version: 0 })
    expect(storage.getItem(key)).toEqual({
      state: { value: "resumed" },
      version: 0,
    })
  })

  it("falls back to no-op memory storage without a window", () => {
    vi.stubGlobal("window", undefined)

    expect(storage.getItem(key)).toBeNull()
    expect(() => {
      storage.setItem(key, { state: { value: "a" }, version: 0 })
      storage.removeItem(key)
    }).not.toThrow()
  })

  it("ignores writes without a window while persistence is suspended", () => {
    vi.stubGlobal("window", undefined)
    suspendPersistence()

    expect(() => {
      storage.setItem(key, { state: { value: "a" }, version: 0 })
      storage.removeItem(key)
    }).not.toThrow()
  })
})
