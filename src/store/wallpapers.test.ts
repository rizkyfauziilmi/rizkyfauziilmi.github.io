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

const second: UserWallpaper = {
  id: "wp-2",
  name: "second.png",
  mime: "image/png",
  filename: "wp-2",
  size: 4,
  createdAt: 2,
}

const third: UserWallpaper = {
  id: "wp-3",
  name: "third.png",
  mime: "image/png",
  filename: "wp-3",
  size: 4,
  createdAt: 3,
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
    vi.restoreAllMocks()
  })

  it("starts with the system wallpaper, cover fit, and slideshow off", () => {
    expect(useWallpapersStore.getState()).toMatchObject({
      selectedId: "default-system",
      wallpapers: [],
      fit: "cover",
      slideshowEnabled: false,
      slideshowIntervalMs: 30_000,
      nextSlideAt: null,
    })
  })

  it("selects built-in and existing user wallpapers while ignoring unknown ids", () => {
    useWallpapersStore.getState().selectWallpaper("default-dark")
    expect(useWallpapersStore.getState().selectedId).toBe("default-dark")

    useWallpapersStore.getState().selectWallpaper("missing")
    expect(useWallpapersStore.getState().selectedId).toBe("default-dark")

    useWallpapersStore.setState({ wallpapers: [existing] })
    useWallpapersStore.getState().selectWallpaper("wp-1")
    expect(useWallpapersStore.getState().selectedId).toBe("wp-1")

    useWallpapersStore.getState().selectWallpaper("default-system")
    expect(useWallpapersStore.getState().selectedId).toBe("default-system")
  })

  it("resets the slideshow countdown when selecting a wallpaper manually", () => {
    const now = vi.spyOn(Date, "now").mockReturnValue(1_000)
    useWallpapersStore.setState({
      wallpapers: [existing, second],
      slideshowEnabled: true,
      selectedId: "wp-1",
      nextSlideAt: 5_000,
    })

    useWallpapersStore.getState().selectWallpaper("wp-2")
    expect(useWallpapersStore.getState().nextSlideAt).toBe(31_000)
    now.mockReturnValue(4_000)
    useWallpapersStore.getState().selectWallpaper("default-system")
    expect(useWallpapersStore.getState().selectedId).toBe("default-system")
    expect(useWallpapersStore.getState().nextSlideAt).toBe(34_000)
  })

  it("normalizes malformed persisted metadata on rehydration merge", () => {
    const options = useWallpapersStore.persist.getOptions()
    const merged = options.merge?.(
      {
        selectedId: "wp-1",
        wallpapers: [null, existing, { ...existing }],
      },
      useWallpapersStore.getState()
    )

    expect(merged).toMatchObject({
      selectedId: "wp-1",
      wallpapers: [existing],
    })
  })

  it("updates and normalizes the wallpaper fit mode", () => {
    useWallpapersStore.getState().setFit("contain")
    expect(useWallpapersStore.getState().fit).toBe("contain")

    useWallpapersStore.getState().setFit("fill" as never)
    expect(useWallpapersStore.getState().fit).toBe("cover")
  })

  it("enables slideshow only with at least two user wallpapers and keeps eligible selections", () => {
    const now = vi.spyOn(Date, "now").mockReturnValue(2_000)

    useWallpapersStore.getState().setSlideshowEnabled(true)
    expect(useWallpapersStore.getState()).toMatchObject({
      slideshowEnabled: false,
      nextSlideAt: null,
      selectedId: "default-system",
    })

    useWallpapersStore.setState({
      wallpapers: [existing],
      selectedId: "wp-1",
    })
    useWallpapersStore.getState().setSlideshowEnabled(true)
    expect(useWallpapersStore.getState()).toMatchObject({
      slideshowEnabled: false,
      nextSlideAt: null,
      selectedId: "wp-1",
    })

    useWallpapersStore.setState({
      wallpapers: [existing, second],
      selectedId: "default-system",
    })
    useWallpapersStore.getState().setSlideshowEnabled(true)
    expect(useWallpapersStore.getState()).toMatchObject({
      slideshowEnabled: true,
      selectedId: "wp-1",
      nextSlideAt: 32_000,
    })

    useWallpapersStore.setState({ selectedId: "wp-2", nextSlideAt: null })
    useWallpapersStore.getState().setSlideshowEnabled(true)
    expect(useWallpapersStore.getState()).toMatchObject({
      slideshowEnabled: true,
      selectedId: "wp-2",
      nextSlideAt: 32_000,
    })

    now.mockReturnValue(8_000)
    useWallpapersStore.getState().setSlideshowEnabled(false)
    expect(useWallpapersStore.getState()).toMatchObject({
      slideshowEnabled: false,
      selectedId: "wp-2",
      nextSlideAt: null,
    })
  })

  it("updates the slideshow interval and resets the due time only when enabled", () => {
    vi.spyOn(Date, "now").mockReturnValue(1_000)

    useWallpapersStore.getState().setSlideshowInterval(300_000)
    expect(useWallpapersStore.getState()).toMatchObject({
      slideshowIntervalMs: 300_000,
      nextSlideAt: null,
    })

    useWallpapersStore.setState({
      slideshowEnabled: true,
      nextSlideAt: 5_000,
    })
    useWallpapersStore.getState().setSlideshowInterval(60_000)
    expect(useWallpapersStore.getState()).toMatchObject({
      slideshowIntervalMs: 60_000,
      nextSlideAt: 61_000,
    })

    useWallpapersStore.getState().setSlideshowInterval(1)
    expect(useWallpapersStore.getState()).toMatchObject({
      slideshowIntervalMs: 30_000,
      nextSlideAt: 31_000,
    })
  })

  it("schedules slideshow runs, clears disabled schedules, and disables below two files", () => {
    useWallpapersStore.setState({ nextSlideAt: 99 })
    useWallpapersStore.getState().scheduleSlideshow(1_000)
    expect(useWallpapersStore.getState().nextSlideAt).toBeNull()

    useWallpapersStore.setState({
      slideshowEnabled: true,
      wallpapers: [existing, second],
      selectedId: "default-system",
    })
    useWallpapersStore.getState().scheduleSlideshow(2_000)
    expect(useWallpapersStore.getState()).toMatchObject({
      selectedId: "wp-1",
      nextSlideAt: 32_000,
    })

    useWallpapersStore.setState({ selectedId: "wp-1" })
    useWallpapersStore.getState().scheduleSlideshow(3_000)
    expect(useWallpapersStore.getState()).toMatchObject({
      selectedId: "wp-1",
      nextSlideAt: 33_000,
    })

    useWallpapersStore.setState({
      wallpapers: [existing],
      selectedId: "wp-1",
    })
    useWallpapersStore.getState().scheduleSlideshow(3_500)
    expect(useWallpapersStore.getState()).toMatchObject({
      slideshowEnabled: false,
      selectedId: "wp-1",
      nextSlideAt: null,
    })

    useWallpapersStore.setState({
      wallpapers: [],
      slideshowEnabled: true,
      selectedId: "default-dark",
    })
    useWallpapersStore.getState().scheduleSlideshow(4_000)
    expect(useWallpapersStore.getState()).toMatchObject({
      slideshowEnabled: false,
      selectedId: "default-dark",
      nextSlideAt: null,
    })

    useWallpapersStore.setState({
      wallpapers: [],
      slideshowEnabled: true,
      selectedId: "wp-1",
    })
    useWallpapersStore.getState().scheduleSlideshow(5_000)
    expect(useWallpapersStore.getState()).toMatchObject({
      slideshowEnabled: false,
      selectedId: "default-system",
      nextSlideAt: null,
    })
  })

  it("advances slideshow through user wallpapers and disables below two files", () => {
    useWallpapersStore.getState().advanceSlideshow(1_000)
    expect(useWallpapersStore.getState().selectedId).toBe("default-system")

    useWallpapersStore.setState({
      slideshowEnabled: true,
      slideshowIntervalMs: 60_000,
      selectedId: "wp-1",
      wallpapers: [existing, second],
    })
    useWallpapersStore.getState().advanceSlideshow(2_000)
    expect(useWallpapersStore.getState()).toMatchObject({
      selectedId: "wp-2",
      nextSlideAt: 62_000,
    })

    useWallpapersStore.getState().advanceSlideshow(3_000)
    expect(useWallpapersStore.getState()).toMatchObject({
      selectedId: "wp-1",
      nextSlideAt: 63_000,
    })

    useWallpapersStore.setState({ selectedId: "default-system" })
    useWallpapersStore.getState().advanceSlideshow(4_000)
    expect(useWallpapersStore.getState()).toMatchObject({
      selectedId: "wp-1",
      nextSlideAt: 64_000,
    })

    useWallpapersStore.setState({
      wallpapers: [existing],
      slideshowEnabled: true,
      selectedId: "wp-1",
      nextSlideAt: 5_000,
    })
    useWallpapersStore.getState().advanceSlideshow(4_500)
    expect(useWallpapersStore.getState()).toMatchObject({
      slideshowEnabled: false,
      selectedId: "wp-1",
      nextSlideAt: null,
    })

    useWallpapersStore.setState({
      wallpapers: [],
      slideshowEnabled: true,
      selectedId: "wp-1",
    })
    useWallpapersStore.getState().advanceSlideshow(5_000)
    expect(useWallpapersStore.getState()).toMatchObject({
      slideshowEnabled: false,
      selectedId: "default-system",
      nextSlideAt: null,
    })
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

  it("resets the slideshow countdown after adding a wallpaper", async () => {
    const now = vi.spyOn(Date, "now").mockReturnValue(5_000)
    useWallpapersStore.setState({
      wallpapers: [existing, second],
      selectedId: "wp-1",
      slideshowEnabled: true,
      nextSlideAt: 6_000,
    })

    await useWallpapersStore.getState().addWallpaper(imageFile())

    const state = useWallpapersStore.getState()
    expect(state.wallpapers).toHaveLength(3)
    expect(state.selectedId).toBe(state.wallpapers[2]!.id)
    expect(state.nextSlideAt).toBe(35_000)
    expect(now).toHaveBeenCalled()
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
      selectedId: "default-system",
      wallpapers: [],
    })
  })

  it("refuses to delete built-in wallpapers and ignores unknown ids", async () => {
    await expect(
      useWallpapersStore.getState().removeWallpaper("default-light")
    ).rejects.toThrow(BUILTIN_WALLPAPER_DELETE_MESSAGE)
    await expect(
      useWallpapersStore.getState().removeWallpaper("default-dark")
    ).rejects.toThrow(BUILTIN_WALLPAPER_DELETE_MESSAGE)
    await expect(
      useWallpapersStore.getState().removeWallpaper("default-system")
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
      selectedId: "default-system",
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

  it("advances slideshow when the active user wallpaper is deleted with files still left", async () => {
    const now = vi.spyOn(Date, "now").mockReturnValue(9_000)
    useWallpapersStore.setState({
      selectedId: "wp-2",
      wallpapers: [existing, second, third],
      slideshowEnabled: true,
      slideshowIntervalMs: 60_000,
      nextSlideAt: 10_000,
    })

    await useWallpapersStore.getState().removeWallpaper("wp-2")
    expect(useWallpapersStore.getState()).toMatchObject({
      wallpapers: [existing, third],
      selectedId: "wp-1",
      slideshowEnabled: true,
      nextSlideAt: 69_000,
    })
    expect(now).toHaveBeenCalled()
  })

  it("disables slideshow when deletion leaves only one user wallpaper", async () => {
    useWallpapersStore.setState({
      selectedId: "wp-2",
      wallpapers: [existing, second],
      slideshowEnabled: true,
      nextSlideAt: 10_000,
    })

    await useWallpapersStore.getState().removeWallpaper("wp-2")
    expect(useWallpapersStore.getState()).toMatchObject({
      wallpapers: [existing],
      selectedId: "wp-1",
      slideshowEnabled: false,
      nextSlideAt: null,
    })
  })

  it("disables slideshow when deleting removes the last user wallpaper", async () => {
    useWallpapersStore.setState({
      selectedId: "wp-1",
      wallpapers: [existing],
      slideshowEnabled: true,
      nextSlideAt: 10_000,
    })
    await useWallpapersStore.getState().removeWallpaper("wp-1")
    expect(useWallpapersStore.getState()).toMatchObject({
      wallpapers: [],
      selectedId: "default-system",
      slideshowEnabled: false,
      nextSlideAt: null,
    })

    useWallpapersStore.setState({
      selectedId: "default-dark",
      wallpapers: [existing],
      slideshowEnabled: true,
      nextSlideAt: 10_000,
    })
    await useWallpapersStore.getState().removeWallpaper("wp-1")
    expect(useWallpapersStore.getState()).toMatchObject({
      wallpapers: [],
      selectedId: "default-dark",
      slideshowEnabled: false,
      nextSlideAt: null,
    })
  })

  it("removes a non-active user wallpaper from the slideshow queue", async () => {
    useWallpapersStore.setState({
      selectedId: "wp-1",
      wallpapers: [existing, second, third],
      slideshowEnabled: true,
      nextSlideAt: 10_000,
    })
    await useWallpapersStore.getState().removeWallpaper("wp-3")
    expect(useWallpapersStore.getState()).toMatchObject({
      wallpapers: [existing, second],
      selectedId: "wp-1",
      slideshowEnabled: true,
      nextSlideAt: 10_000,
    })

    await useWallpapersStore.getState().removeWallpaper("wp-2")
    expect(useWallpapersStore.getState()).toMatchObject({
      wallpapers: [existing],
      selectedId: "wp-1",
      slideshowEnabled: false,
      nextSlideAt: null,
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

  it("persists wallpaper settings without the transient schedule and merges legacy state", () => {
    useWallpapersStore.setState({
      selectedId: "wp-1",
      wallpapers: [existing, second],
      fit: "contain",
      slideshowEnabled: true,
      slideshowIntervalMs: 60_000,
      nextSlideAt: 99,
    })
    const options = useWallpapersStore.persist.getOptions()

    expect(options.partialize?.(useWallpapersStore.getState())).toEqual({
      selectedId: "wp-1",
      wallpapers: [existing, second],
      fit: "contain",
      slideshowEnabled: true,
      slideshowIntervalMs: 60_000,
    })
    expect(options.name).toBe("wallpapers")
    expect(
      options.merge?.(
        { selectedId: null, wallpapers: [existing] },
        useWallpapersStore.getState()
      )
    ).toMatchObject({
      selectedId: "default-system",
      wallpapers: [existing],
      fit: "cover",
      slideshowEnabled: false,
      slideshowIntervalMs: 30_000,
    })
  })
})
