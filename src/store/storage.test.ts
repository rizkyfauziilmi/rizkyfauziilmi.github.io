import { createPersistStorage } from "@/store/storage"

describe("persist storage", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("falls back to no-op memory storage without a window", () => {
    const storage = createPersistStorage<{ count: number }>()!

    expect(storage.getItem("settings")).toBeNull()
    expect(() =>
      storage.setItem("settings", { state: { count: 1 }, version: 0 })
    ).not.toThrow()
    expect(() => storage.removeItem("settings")).not.toThrow()
  })

  it("uses localStorage when a window exists", () => {
    const values = new Map<string, string>()
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
        removeItem: (key: string) => values.delete(key),
      },
    })
    const storage = createPersistStorage<{ count: number }>()!

    storage.setItem("settings", { state: { count: 2 }, version: 1 })
    expect(storage.getItem("settings")).toEqual({
      state: { count: 2 },
      version: 1,
    })
    storage.removeItem("settings")
    expect(storage.getItem("settings")).toBeNull()
  })
})
