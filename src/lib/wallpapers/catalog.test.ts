import {
  BUILTIN_WALLPAPERS,
  getActiveWallpaperId,
  getBuiltinWallpaper,
  getDefaultWallpaperId,
  isBuiltinWallpaperId,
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
  it("exposes the two built-in wallpapers and looks them up by id", () => {
    expect(BUILTIN_WALLPAPERS).toHaveLength(2)
    expect(BUILTIN_WALLPAPERS.map((wallpaper) => wallpaper.url)).toEqual([
      "/orb-light.webp",
      "/orb-dark.png",
    ])
    expect(getBuiltinWallpaper("default-light")).toEqual(BUILTIN_WALLPAPERS[0])
    expect(getBuiltinWallpaper("user-1")).toBeUndefined()
  })

  it("identifies built-in ids", () => {
    expect(isBuiltinWallpaperId("default-light")).toBe(true)
    expect(isBuiltinWallpaperId("default-dark")).toBe(true)
    expect(isBuiltinWallpaperId("user-1")).toBe(false)
  })

  it("maps themes to their default built-in wallpaper", () => {
    expect(getDefaultWallpaperId("light")).toBe("default-light")
    expect(getDefaultWallpaperId("dark")).toBe("default-dark")
  })

  it("resolves explicit selections and falls back to the theme default", () => {
    expect(getActiveWallpaperId(null, [], "light")).toBe("default-light")
    expect(getActiveWallpaperId(null, [], "dark")).toBe("default-dark")
    expect(getActiveWallpaperId("default-light", [], "dark")).toBe(
      "default-light"
    )
    expect(getActiveWallpaperId("user-1", [userWallpaper], "light")).toBe(
      "user-1"
    )
    expect(getActiveWallpaperId("missing", [userWallpaper], "dark")).toBe(
      "default-dark"
    )
  })
})
