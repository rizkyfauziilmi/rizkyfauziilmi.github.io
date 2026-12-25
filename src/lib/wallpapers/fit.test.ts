import {
  DEFAULT_WALLPAPER_FIT,
  WALLPAPER_FIT_IDS,
  WALLPAPER_FIT_OPTIONS,
  getWallpaperFitStyle,
  isWallpaperFit,
  normalizeWallpaperFit,
} from "@/lib/wallpapers/fit"

describe("wallpaper fit", () => {
  it("exposes fit options and validates fit ids", () => {
    expect(WALLPAPER_FIT_IDS).toEqual([
      "cover",
      "contain",
      "stretch",
      "center",
      "tile",
    ])
    expect(WALLPAPER_FIT_OPTIONS.map((option) => option.id)).toEqual(
      WALLPAPER_FIT_IDS
    )
    expect(DEFAULT_WALLPAPER_FIT).toBe("cover")
    expect(isWallpaperFit("contain")).toBe(true)
    expect(isWallpaperFit("fill")).toBe(false)
    expect(isWallpaperFit(null)).toBe(false)
  })

  it("normalizes missing or unsupported fit modes to cover", () => {
    expect(normalizeWallpaperFit("tile")).toBe("tile")
    expect(normalizeWallpaperFit("stretch")).toBe("stretch")
    expect(normalizeWallpaperFit("unknown")).toBe("cover")
    expect(normalizeWallpaperFit(undefined)).toBe("cover")
  })

  it("maps every mode to its background CSS values", () => {
    expect(getWallpaperFitStyle("cover")).toEqual({
      backgroundSize: "cover",
      backgroundRepeat: "no-repeat",
      backgroundPosition: "center",
    })
    expect(getWallpaperFitStyle("contain")).toEqual({
      backgroundSize: "contain",
      backgroundRepeat: "no-repeat",
      backgroundPosition: "center",
    })
    expect(getWallpaperFitStyle("stretch")).toEqual({
      backgroundSize: "100% 100%",
      backgroundRepeat: "no-repeat",
      backgroundPosition: "center",
    })
    expect(getWallpaperFitStyle("center")).toEqual({
      backgroundSize: "auto",
      backgroundRepeat: "no-repeat",
      backgroundPosition: "center",
    })
    expect(getWallpaperFitStyle("tile")).toEqual({
      backgroundSize: "auto",
      backgroundRepeat: "repeat",
      backgroundPosition: "center",
    })
  })
})
