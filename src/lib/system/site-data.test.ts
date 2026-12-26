// @vitest-environment jsdom
import { clearSiteData, reloadPage } from "@/lib/system/site-data"

function notFoundError() {
  const error = new Error("missing")
  error.name = "NotFoundError"
  return error
}

function stubRoot(names: string[]) {
  const removeEntry = vi.fn<
    (name: string, options?: { recursive?: boolean }) => Promise<void>
  >(() => Promise.resolve())
  const root = {
    entries: () =>
      (async function* entries() {
        for (const name of names) {
          yield [name, {}] as [string, FileSystemHandle]
        }
      })(),
    removeEntry,
  }
  const getDirectory = vi.fn(() => Promise.resolve(root))
  vi.stubGlobal("navigator", { storage: { getDirectory } })
  return { getDirectory, removeEntry }
}

describe("site data reset helpers", () => {
  beforeEach(() => {
    window.localStorage.clear()
    window.sessionStorage.clear()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("clears all OPFS entries and browser storage", async () => {
    window.localStorage.setItem("settings", "{}")
    window.sessionStorage.setItem("session", "1")
    const { getDirectory, removeEntry } = stubRoot(["wallpapers", "other"])

    await clearSiteData()

    expect(getDirectory).toHaveBeenCalledTimes(1)
    expect(removeEntry).toHaveBeenNthCalledWith(1, "wallpapers", {
      recursive: true,
    })
    expect(removeEntry).toHaveBeenNthCalledWith(2, "other", {
      recursive: true,
    })
    expect(window.localStorage.length).toBe(0)
    expect(window.sessionStorage.length).toBe(0)
  })

  it("clears browser storage when OPFS is unavailable", async () => {
    vi.stubGlobal("navigator", {})
    window.localStorage.setItem("settings", "{}")

    await clearSiteData()

    expect(window.localStorage.length).toBe(0)

    vi.stubGlobal("navigator", undefined)
    window.localStorage.setItem("settings", "{}")
    await clearSiteData()
    expect(window.localStorage.length).toBe(0)
  })

  it("aborts before clearing browser storage when OPFS root access fails", async () => {
    const failure = new Error("denied")
    vi.stubGlobal("navigator", {
      storage: { getDirectory: vi.fn(() => Promise.reject(failure)) },
    })
    window.localStorage.setItem("settings", "{}")

    await expect(clearSiteData()).rejects.toBe(failure)
    expect(window.localStorage.getItem("settings")).toBe("{}")
  })

  it("ignores entries that already disappeared", async () => {
    const { removeEntry } = stubRoot(["wallpapers"])
    removeEntry.mockRejectedValueOnce(notFoundError())
    window.localStorage.setItem("settings", "{}")

    await clearSiteData()

    expect(window.localStorage.length).toBe(0)
  })

  it("aborts before clearing browser storage when OPFS deletion fails", async () => {
    const { removeEntry } = stubRoot(["wallpapers"])
    removeEntry.mockRejectedValueOnce(new Error("busy"))
    window.localStorage.setItem("settings", "{}")

    await expect(clearSiteData()).rejects.toThrow("busy")

    expect(window.localStorage.getItem("settings")).toBe("{}")
  })

  it("reloads the page and safely no-ops without a window", () => {
    const reload = vi.fn()
    vi.stubGlobal("location", { reload })

    reloadPage()
    expect(reload).toHaveBeenCalledTimes(1)

    vi.stubGlobal("window", undefined)
    expect(() => reloadPage()).not.toThrow()
  })

  it("skips browser storage cleanup without a window", async () => {
    const { removeEntry } = stubRoot(["wallpapers"])
    vi.stubGlobal("window", undefined)

    await expect(clearSiteData()).resolves.toBeUndefined()
    expect(removeEntry).toHaveBeenCalledWith("wallpapers", { recursive: true })
  })
})
