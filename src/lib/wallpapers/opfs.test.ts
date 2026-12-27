import {
  deleteWallpaperFile,
  isNotFoundError,
  isOpfsSupported,
  readWallpaperFile,
  resumeWallpaperOperations,
  suspendWallpaperOperations,
  waitForPendingWallpaperOperations,
  WALLPAPER_OPERATIONS_SUSPENDED_MESSAGE,
  writeWallpaperFile,
} from "@/lib/wallpapers/opfs"

function notFoundError() {
  const error = new Error("missing")
  error.name = "NotFoundError"
  return error
}

function stubRoot(root: unknown) {
  const getDirectory = vi.fn(() => Promise.resolve(root))
  vi.stubGlobal("navigator", { storage: { getDirectory } })
  return getDirectory
}

describe("OPFS wallpaper storage", () => {
  afterEach(() => {
    resumeWallpaperOperations()
    vi.unstubAllGlobals()
  })

  it("detects whether the browser exposes OPFS", () => {
    vi.stubGlobal("navigator", undefined)
    expect(isOpfsSupported()).toBe(false)

    vi.stubGlobal("navigator", {})
    expect(isOpfsSupported()).toBe(false)

    vi.stubGlobal("navigator", { storage: { getDirectory: "nope" } })
    expect(isOpfsSupported()).toBe(false)

    stubRoot({})
    expect(isOpfsSupported()).toBe(true)
  })

  it("writes a wallpaper blob into the wallpapers directory", async () => {
    const write = vi.fn(() => Promise.resolve())
    const close = vi.fn(() => Promise.resolve())
    const getFileHandle = vi.fn(() =>
      Promise.resolve({
        createWritable: () => Promise.resolve({ write, close }),
      })
    )
    const directory = { getFileHandle }
    const root = {
      getDirectoryHandle: vi.fn(() => Promise.resolve(directory)),
    }
    const getDirectory = stubRoot(root)
    const blob = new Blob(["wallpaper"])

    await writeWallpaperFile("wp-1", blob)

    expect(getDirectory).toHaveBeenCalledTimes(1)
    expect(root.getDirectoryHandle).toHaveBeenCalledWith("wallpapers", {
      create: true,
    })
    expect(getFileHandle).toHaveBeenCalledWith("wp-1", { create: true })
    expect(write).toHaveBeenCalledWith(blob)
    expect(close).toHaveBeenCalledTimes(1)
  })

  it("rejects writes when OPFS is unavailable or the write fails", async () => {
    vi.stubGlobal("navigator", {})
    await expect(writeWallpaperFile("wp-1", new Blob(["x"]))).rejects.toThrow(
      "OPFS is not supported"
    )

    const write = vi.fn(() => Promise.reject(new Error("quota")))
    const close = vi.fn(() => Promise.resolve())
    const abort = vi.fn(() => Promise.resolve())
    const directory = {
      getFileHandle: vi.fn(() =>
        Promise.resolve({
          createWritable: () => Promise.resolve({ write, close, abort }),
        })
      ),
    }
    stubRoot({
      getDirectoryHandle: vi.fn(() => Promise.resolve(directory)),
    })

    await expect(writeWallpaperFile("wp-1", new Blob(["x"]))).rejects.toThrow(
      "quota"
    )
    expect(abort).toHaveBeenCalledTimes(1)
    expect(close).not.toHaveBeenCalled()
  })

  it("reads a wallpaper file from OPFS", async () => {
    const file = new File(["wallpaper"], "wp-1", { type: "image/png" })
    const getFile = vi.fn(() => Promise.resolve(file))
    const getFileHandle = vi.fn(() => Promise.resolve({ getFile }))
    const directory = { getFileHandle }
    const root = {
      getDirectoryHandle: vi.fn(() => Promise.resolve(directory)),
    }
    stubRoot(root)

    await expect(readWallpaperFile("wp-1")).resolves.toBe(file)
    expect(getFileHandle).toHaveBeenCalledWith("wp-1")
    expect(getFile).toHaveBeenCalledTimes(1)
  })

  it("rejects reads when OPFS is unavailable or the file is missing", async () => {
    vi.stubGlobal("navigator", {})
    await expect(readWallpaperFile("wp-1")).rejects.toThrow(
      "OPFS is not supported"
    )

    stubRoot({
      getDirectoryHandle: vi.fn(() => Promise.reject(notFoundError())),
    })
    await expect(readWallpaperFile("wp-1")).rejects.toMatchObject({
      name: "NotFoundError",
    })
  })

  it("deletes a wallpaper file and ignores already-missing files", async () => {
    const removeEntry = vi.fn(() => Promise.resolve())
    const directory = { removeEntry }
    stubRoot({
      getDirectoryHandle: vi.fn(() => Promise.resolve(directory)),
    })

    await deleteWallpaperFile("wp-1")
    expect(removeEntry).toHaveBeenCalledWith("wp-1")

    removeEntry.mockRejectedValueOnce(notFoundError())
    await expect(deleteWallpaperFile("wp-1")).resolves.toBeUndefined()
  })

  it("rejects deletes when OPFS is unavailable or deletion fails", async () => {
    vi.stubGlobal("navigator", {})
    await expect(deleteWallpaperFile("wp-1")).rejects.toThrow(
      "OPFS is not supported"
    )

    stubRoot({
      getDirectoryHandle: vi.fn(() =>
        Promise.resolve({
          removeEntry: vi.fn(() => Promise.reject(new Error("busy"))),
        })
      ),
    })
    await expect(deleteWallpaperFile("wp-1")).rejects.toThrow("busy")
  })

  it("recognizes NotFoundError values", () => {
    expect(isNotFoundError(notFoundError())).toBe(true)
    expect(isNotFoundError(new Error("other"))).toBe(false)
    expect(isNotFoundError({ name: "NotFoundError" })).toBe(true)
    expect(isNotFoundError({})).toBe(false)
    expect(isNotFoundError(null)).toBe(false)
    expect(isNotFoundError("NotFoundError")).toBe(false)
  })

  it("waits for in-flight writes and deletes to settle", async () => {
    let finishWrite!: () => void
    const writePending = new Promise<void>((resolve) => {
      finishWrite = resolve
    })
    const write = vi.fn(() => writePending)
    const close = vi.fn(() => Promise.resolve())
    const getFileHandle = vi.fn(() =>
      Promise.resolve({
        createWritable: () => Promise.resolve({ write, close }),
      })
    )
    stubRoot({
      getDirectoryHandle: vi.fn(() =>
        Promise.resolve({ getFileHandle, removeEntry: vi.fn() })
      ),
    })

    const writePromise = writeWallpaperFile("wp-1", new Blob(["x"]))
    let settled = false
    const waiting = waitForPendingWallpaperOperations().then(() => {
      settled = true
    })
    await Promise.resolve()
    expect(settled).toBe(false)

    finishWrite()
    await waiting
    expect(settled).toBe(true)
    await writePromise

    const removePending = vi.fn(() => Promise.reject(new Error("busy")))
    stubRoot({
      getDirectoryHandle: vi.fn(() =>
        Promise.resolve({ removeEntry: removePending })
      ),
    })
    const deletePromise = deleteWallpaperFile("wp-1")
    await expect(waitForPendingWallpaperOperations()).resolves.toBeUndefined()
    await expect(deletePromise).rejects.toThrow("busy")
  })

  it("blocks new writes and deletes while operations are suspended", async () => {
    const removeEntry = vi.fn(() => Promise.resolve())
    stubRoot({
      getDirectoryHandle: vi.fn(() => Promise.resolve({ removeEntry })),
    })
    suspendWallpaperOperations()

    await expect(writeWallpaperFile("wp-1", new Blob(["x"]))).rejects.toThrow(
      WALLPAPER_OPERATIONS_SUSPENDED_MESSAGE
    )
    await expect(deleteWallpaperFile("wp-1")).rejects.toThrow(
      WALLPAPER_OPERATIONS_SUSPENDED_MESSAGE
    )
    expect(removeEntry).not.toHaveBeenCalled()

    resumeWallpaperOperations()
    await expect(deleteWallpaperFile("wp-1")).resolves.toBeUndefined()
    expect(removeEntry).toHaveBeenCalledWith("wp-1")
  })
})
