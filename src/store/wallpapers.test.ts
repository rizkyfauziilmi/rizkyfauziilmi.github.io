import type { UserWallpaper } from "@/lib/wallpapers/catalog"
import {
  BUILTIN_WALLPAPER_DELETE_MESSAGE,
  INVALID_WALLPAPER_IMAGE_MESSAGE,
  MAX_WALLPAPER_SIZE_BYTES,
  OPFS_UNAVAILABLE_MESSAGE,
  WALLPAPER_DELETE_ERROR_MESSAGE,
  WALLPAPER_SAVE_ERROR_MESSAGE,
} from "@/lib/wallpapers/validation"
import { useWallpapersStore } from "@/store/wallpapers"

const opfsMock = vi.hoisted(() => ({
  isOpfsSupported: vi.fn<() => boolean>(() => true),
  writeWallpaperFile: vi.fn<(filename: string, blob: Blob) => Promise<void>>(
    () => Promise.resolve()
  ),
  deleteWallpaperFile: vi.fn<(filename: string) => Promise<void>>(() =>
    Promise.resolve()
  ),
}))

vi.mock("@/lib/wallpapers/opfs", () => opfsMock)

const existing: UserWallpaper = {
  id: "wp-1",
  name: "banner.png",
  mime: "image/png",
  filename: "wp-1",
  size: 4,
  createdAt: 1,
}

function imageFile(name = "holiday.webp") {
  return new File(["data"], name, { type: "image/webp" })
}

describe("useWallpapersStore", () => {
  beforeEach(() => {
    opfsMock.isOpfsSupported.mockReset().mockReturnValue(true)
    opfsMock.writeWallpaperFile.mockReset().mockResolvedValue(undefined)
    opfsMock.deleteWallpaperFile.mockReset().mockResolvedValue(undefined)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("selects built-in and existing user wallpapers while ignoring unknown ids", () => {
    expect(useWallpapersStore.getState()).toMatchObject({
      selectedId: null,
      wallpapers: [],
    })

    useWallpapersStore.getState().selectWallpaper("default-dark")
    expect(useWallpapersStore.getState().selectedId).toBe("default-dark")

    useWallpapersStore.getState().selectWallpaper("missing")
    expect(useWallpapersStore.getState().selectedId).toBe("default-dark")

    useWallpapersStore.setState({ wallpapers: [existing] })
    useWallpapersStore.getState().selectWallpaper("wp-1")
    expect(useWallpapersStore.getState().selectedId).toBe("wp-1")

    useWallpapersStore.getState().selectWallpaper(null)
    expect(useWallpapersStore.getState().selectedId).toBeNull()
  })

  it("writes an uploaded wallpaper to OPFS, stores metadata, and selects it", async () => {
    const file = imageFile()

    await useWallpapersStore.getState().addWallpaper(file)

    const state = useWallpapersStore.getState()
    expect(state.wallpapers).toHaveLength(1)
    const added = state.wallpapers[0]!
    expect(added).toMatchObject({
      name: "holiday.webp",
      mime: "image/webp",
      filename: added.id,
      size: 4,
    })
    expect(added.createdAt).toEqual(expect.any(Number))
    expect(state.selectedId).toBe(added.id)
    expect(opfsMock.writeWallpaperFile).toHaveBeenCalledWith(added.id, file)
  })

  it("rejects empty, unsupported, and oversized uploads before writing", async () => {
    const addWallpaper = useWallpapersStore.getState().addWallpaper

    await expect(
      addWallpaper(new File([], "empty.png", { type: "image/png" }))
    ).rejects.toThrow("The selected wallpaper file is empty.")
    await expect(
      addWallpaper(new File(["x"], "notes.txt", { type: "text/plain" }))
    ).rejects.toThrow("Choose a PNG, JPEG, or WebP image.")
    await expect(
      addWallpaper({
        name: "big.png",
        type: "image/png",
        size: MAX_WALLPAPER_SIZE_BYTES + 1,
      } as File)
    ).rejects.toThrow("Wallpaper must be 25 MB or smaller.")

    expect(opfsMock.writeWallpaperFile).not.toHaveBeenCalled()
    expect(useWallpapersStore.getState().wallpapers).toEqual([])
  })

  it("rejects uploads when OPFS is unavailable or the image cannot be decoded", async () => {
    opfsMock.isOpfsSupported.mockReturnValue(false)
    await expect(
      useWallpapersStore.getState().addWallpaper(imageFile())
    ).rejects.toThrow(OPFS_UNAVAILABLE_MESSAGE)
    expect(opfsMock.writeWallpaperFile).not.toHaveBeenCalled()

    opfsMock.isOpfsSupported.mockReturnValue(true)
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn(() => Promise.reject(new Error("bad image")))
    )
    await expect(
      useWallpapersStore.getState().addWallpaper(imageFile())
    ).rejects.toThrow(INVALID_WALLPAPER_IMAGE_MESSAGE)
    expect(opfsMock.writeWallpaperFile).not.toHaveBeenCalled()
    expect(useWallpapersStore.getState().wallpapers).toEqual([])
  })

  it("keeps metadata unchanged when writing the file fails", async () => {
    opfsMock.writeWallpaperFile.mockRejectedValue(new Error("quota"))

    await expect(
      useWallpapersStore.getState().addWallpaper(imageFile())
    ).rejects.toThrow(WALLPAPER_SAVE_ERROR_MESSAGE)

    expect(useWallpapersStore.getState()).toMatchObject({
      selectedId: null,
      wallpapers: [],
    })
  })

  it("refuses to delete built-in wallpapers and ignores unknown ids", async () => {
    await expect(
      useWallpapersStore.getState().removeWallpaper("default-light")
    ).rejects.toThrow(BUILTIN_WALLPAPER_DELETE_MESSAGE)
    expect(opfsMock.deleteWallpaperFile).not.toHaveBeenCalled()

    useWallpapersStore.setState({
      selectedId: "wp-1",
      wallpapers: [existing],
    })
    await useWallpapersStore.getState().removeWallpaper("missing")
    expect(opfsMock.deleteWallpaperFile).not.toHaveBeenCalled()
    expect(useWallpapersStore.getState().wallpapers).toEqual([existing])
  })

  it("deletes a user wallpaper and resets selection only when it was active", async () => {
    useWallpapersStore.setState({
      selectedId: "wp-1",
      wallpapers: [existing],
    })
    await useWallpapersStore.getState().removeWallpaper("wp-1")

    expect(opfsMock.deleteWallpaperFile).toHaveBeenCalledWith("wp-1")
    expect(useWallpapersStore.getState()).toMatchObject({
      selectedId: null,
      wallpapers: [],
    })

    opfsMock.deleteWallpaperFile.mockClear()
    useWallpapersStore.setState({
      selectedId: "default-dark",
      wallpapers: [existing],
    })
    await useWallpapersStore.getState().removeWallpaper("wp-1")

    expect(opfsMock.deleteWallpaperFile).toHaveBeenCalledWith("wp-1")
    expect(useWallpapersStore.getState()).toMatchObject({
      selectedId: "default-dark",
      wallpapers: [],
    })
  })

  it("keeps metadata when deleting the OPFS file fails", async () => {
    useWallpapersStore.setState({
      selectedId: "wp-1",
      wallpapers: [existing],
    })
    opfsMock.deleteWallpaperFile.mockRejectedValue(new Error("busy"))

    await expect(
      useWallpapersStore.getState().removeWallpaper("wp-1")
    ).rejects.toThrow(WALLPAPER_DELETE_ERROR_MESSAGE)

    expect(useWallpapersStore.getState()).toMatchObject({
      selectedId: "wp-1",
      wallpapers: [existing],
    })
  })

  it("persists only selection and wallpaper metadata", () => {
    useWallpapersStore.setState({
      selectedId: "wp-1",
      wallpapers: [existing],
    })
    const partialize = useWallpapersStore.persist.getOptions().partialize

    expect(partialize?.(useWallpapersStore.getState())).toEqual({
      selectedId: "wp-1",
      wallpapers: [existing],
    })
    expect(useWallpapersStore.persist.getOptions().name).toBe("wallpapers")
  })
})
