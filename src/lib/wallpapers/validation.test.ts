import {
  MAX_WALLPAPER_SIZE_BYTES,
  WALLPAPER_MIME_TYPES,
  canDecodeWallpaperImage,
  getWallpaperErrorMessage,
  getWallpaperFileErrorMessage,
  validateWallpaperFile,
} from "@/lib/wallpapers/validation"

describe("wallpaper validation", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("accepts supported image types within the size limit", () => {
    for (const type of WALLPAPER_MIME_TYPES) {
      expect(validateWallpaperFile({ type, size: 100 })).toBeNull()
    }
    expect(
      validateWallpaperFile({
        type: "image/png",
        size: MAX_WALLPAPER_SIZE_BYTES,
      })
    ).toBeNull()
  })

  it("rejects empty, unsupported, and oversized files with readable messages", () => {
    expect(validateWallpaperFile({ type: "image/png", size: 0 })).toBe("empty")
    expect(validateWallpaperFile({ type: "text/plain", size: 10 })).toBe("type")
    expect(
      validateWallpaperFile({
        type: "image/png",
        size: MAX_WALLPAPER_SIZE_BYTES + 1,
      })
    ).toBe("size")

    expect(getWallpaperFileErrorMessage("empty")).toBe(
      "The selected wallpaper file is empty."
    )
    expect(getWallpaperFileErrorMessage("type")).toBe(
      "Choose a PNG, JPEG, or WebP image."
    )
    expect(getWallpaperFileErrorMessage("size")).toBe(
      "Wallpaper must be 25 MB or smaller."
    )
  })

  it("checks image decoding when the browser supports it", async () => {
    const close = vi.fn()
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn(() => Promise.resolve({ close }))
    )

    await expect(canDecodeWallpaperImage(new Blob(["x"]))).resolves.toBe(true)
    expect(close).toHaveBeenCalledTimes(1)

    vi.stubGlobal(
      "createImageBitmap",
      vi.fn(() => Promise.reject(new Error("bad image")))
    )
    await expect(canDecodeWallpaperImage(new Blob(["x"]))).resolves.toBe(false)

    vi.stubGlobal("createImageBitmap", undefined)
    await expect(canDecodeWallpaperImage(new Blob(["x"]))).resolves.toBe(true)
  })

  it("extracts messages from action rejections", () => {
    expect(getWallpaperErrorMessage(new Error("quota"))).toBe("quota")
    expect(getWallpaperErrorMessage(new Error(""))).toBe(
      "Something went wrong while updating wallpapers."
    )
    expect(getWallpaperErrorMessage("boom")).toBe(
      "Something went wrong while updating wallpapers."
    )
  })
})
