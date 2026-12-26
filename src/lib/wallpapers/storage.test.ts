import type { UserWallpaper } from "@/lib/wallpapers/catalog"
import {
  formatStorageBytes,
  getWallpaperStorageSummary,
} from "@/lib/wallpapers/storage"

const wallpaper = (size: number): UserWallpaper => ({
  id: "wp",
  name: "wallpaper.png",
  mime: "image/png",
  filename: "wp",
  size,
  createdAt: 1,
})

describe("wallpaper storage helpers", () => {
  it("summarizes wallpaper count and valid sizes", () => {
    expect(getWallpaperStorageSummary([])).toEqual({
      count: 0,
      totalBytes: 0,
    })
    expect(
      getWallpaperStorageSummary([
        wallpaper(1024),
        wallpaper(2048),
        wallpaper(-1),
        wallpaper(Number.NaN),
        wallpaper(Number.POSITIVE_INFINITY),
      ])
    ).toEqual({ count: 5, totalBytes: 3072 })
  })

  it("formats byte sizes across units", () => {
    expect(formatStorageBytes(0)).toBe("0 B")
    expect(formatStorageBytes(512)).toBe("512 B")
    expect(formatStorageBytes(-100)).toBe("0 B")
    expect(formatStorageBytes(Number.NaN)).toBe("0 B")
    expect(formatStorageBytes(1024)).toBe("1 KB")
    expect(formatStorageBytes(1536)).toBe("1.5 KB")
    expect(formatStorageBytes(10 * 1024)).toBe("10 KB")
    expect(formatStorageBytes(1024 ** 2)).toBe("1 MB")
    expect(formatStorageBytes(5.5 * 1024 ** 2)).toBe("5.5 MB")
    expect(formatStorageBytes(2 * 1024 ** 4)).toBe("2 TB")
  })
})
