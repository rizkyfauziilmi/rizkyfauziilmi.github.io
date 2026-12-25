import {
  BUILTIN_WALLPAPERS,
  SYSTEM_WALLPAPER_ID,
  getBuiltinWallpaper,
  getDefaultWallpaperId,
  getDefaultWallpaperUrl,
  isBuiltinWallpaperId,
  isSystemWallpaperId,
  normalizeSelectedWallpaperId,
  resolveWallpaperId,
  type UserWallpaper,
} from "@/lib/wallpapers/catalog"

const userWallpaper: UserWallpaper = {
  id: "user-1",
  name: "banner.png",
  mime: "image/png",
  filename: "user-1",
  size: 1234,
  createdAt: 1,
}

describe("wallpaper catalog", () => {
  it("exposes the two concrete built-in wallpapers and looks them up by id", () => {
    expect(BUILTIN_WALLPAPERS).toHaveLength(2)
    expect(BUILTIN_WALLPAPERS.map((wallpaper) => wallpaper.url)).toEqual([
      "/orb-light.webp",
      "/orb-dark.png",
    ])
    expect(getBuiltinWallpaper("default-light")).toEqual(BUILTIN_WALLPAPERS[0])
    expect(getBuiltinWallpaper("default-dark")).toEqual(BUILTIN_WALLPAPERS[1])
    expect(getBuiltinWallpaper(SYSTEM_WALLPAPER_ID)).toBeUndefined()
    expect(getBuiltinWallpaper("user-1")).toBeUndefined()
  })

  it("identifies built-in and system ids", () => {
    expect(isBuiltinWallpaperId("default-system")).toBe(true)
    expect(isBuiltinWallpaperId("default-light")).toBe(true)
    expect(isBuiltinWallpaperId("default-dark")).toBe(true)
    expect(isBuiltinWallpaperId("user-1")).toBe(false)
    expect(isSystemWallpaperId("default-system")).toBe(true)
    expect(isSystemWallpaperId("default-light")).toBe(false)
  })

  it("maps themes to their default built-in wallpaper and URL", () => {
    expect(getDefaultWallpaperId("light")).toBe("default-light")
    expect(getDefaultWallpaperId("dark")).toBe("default-dark")
    expect(getDefaultWallpaperUrl("light")).toBe("/orb-light.webp")
    expect(getDefaultWallpaperUrl("dark")).toBe("/orb-dark.png")
  })

  it("normalizes selections and falls back to the system option", () => {
    expect(normalizeSelectedWallpaperId("default-system", [])).toBe(
      "default-system"
    )
    expect(normalizeSelectedWallpaperId("default-light", [])).toBe(
      "default-light"
    )
    expect(normalizeSelectedWallpaperId("user-1", [userWallpaper])).toBe(
      "user-1"
    )
    expect(normalizeSelectedWallpaperId(null, [userWallpaper])).toBe(
      "default-system"
    )
    expect(normalizeSelectedWallpaperId(undefined, [])).toBe("default-system")
    expect(normalizeSelectedWallpaperId("missing", [userWallpaper])).toBe(
      "default-system"
    )
  })

  it("resolves the system option per theme and keeps explicit selections", () => {
    expect(resolveWallpaperId("default-system", [], "light")).toBe(
      "default-light"
    )
    expect(resolveWallpaperId("default-system", [], "dark")).toBe(
      "default-dark"
    )
    expect(resolveWallpaperId(null, [], "dark")).toBe("default-dark")
    expect(resolveWallpaperId("default-light", [], "dark")).toBe(
      "default-light"
    )
    expect(resolveWallpaperId("user-1", [userWallpaper], "light")).toBe(
      "user-1"
    )
    expect(resolveWallpaperId("missing", [userWallpaper], "dark")).toBe(
      "default-dark"
    )
  })
})
