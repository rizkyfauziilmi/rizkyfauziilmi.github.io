import type { UserWallpaper } from "@/lib/wallpapers/catalog"
import {
  INITIAL_WALLPAPERS_DATA,
  normalizeWallpapersData,
} from "@/lib/wallpapers/state"

const wallpaper: UserWallpaper = {
  id: "wp-1",
  name: "banner.png",
  mime: "image/png",
  filename: "wp-1",
  size: 4,
  createdAt: 1,
}

const secondWallpaper: UserWallpaper = {
  id: "wp-2",
  name: "second.png",
  mime: "image/png",
  filename: "wp-2",
  size: 4,
  createdAt: 2,
}

describe("wallpaper persisted state normalization", () => {
  it("starts with the system wallpaper, cover fit, and slideshow off", () => {
    expect(INITIAL_WALLPAPERS_DATA).toEqual({
      selectedId: "default-system",
      wallpapers: [],
      fit: "cover",
      slideshowEnabled: false,
      slideshowIntervalMs: 30_000,
    })
  })

  it("migrates legacy null selections to the system option", () => {
    expect(
      normalizeWallpapersData({
        selectedId: null,
        wallpapers: [wallpaper],
      })
    ).toEqual({
      selectedId: "default-system",
      wallpapers: [wallpaper],
      fit: "cover",
      slideshowEnabled: false,
      slideshowIntervalMs: 30_000,
    })
  })

  it("returns defaults for missing or non-object input", () => {
    expect(normalizeWallpapersData(null)).toEqual(INITIAL_WALLPAPERS_DATA)
    expect(normalizeWallpapersData("corrupt")).toEqual(INITIAL_WALLPAPERS_DATA)
    expect(normalizeWallpapersData({})).toEqual(INITIAL_WALLPAPERS_DATA)
    expect(
      normalizeWallpapersData({
        wallpapers: "not-an-array",
        selectedId: 42,
      })
    ).toEqual(INITIAL_WALLPAPERS_DATA)
  })

  it("drops malformed, built-in, and duplicate wallpaper entries", () => {
    const normalized = normalizeWallpapersData({
      selectedId: "wp-2",
      wallpapers: [
        null,
        "not-an-object",
        { ...wallpaper, id: "" },
        { ...wallpaper, id: "default-light" },
        { ...wallpaper, name: "" },
        { ...wallpaper, mime: "" },
        { ...wallpaper, filename: "" },
        { ...wallpaper, size: "4" },
        { ...wallpaper, size: Number.NaN },
        { ...wallpaper, size: -1 },
        { ...wallpaper, createdAt: "1" },
        { ...wallpaper, createdAt: Number.POSITIVE_INFINITY },
        { ...wallpaper, createdAt: -1 },
        wallpaper,
        { ...wallpaper },
        secondWallpaper,
      ],
    })

    expect(normalized).toMatchObject({
      selectedId: "wp-2",
      wallpapers: [wallpaper, secondWallpaper],
    })

    expect(
      normalizeWallpapersData({
        selectedId: "wp-1",
        wallpapers: [null],
      })
    ).toMatchObject({
      selectedId: "default-system",
      wallpapers: [],
    })
  })

  it("keeps valid settings and disables slideshow below two user wallpapers", () => {
    expect(
      normalizeWallpapersData({
        selectedId: "wp-1",
        wallpapers: [wallpaper, secondWallpaper],
        fit: "stretch",
        slideshowEnabled: true,
        slideshowIntervalMs: 60_000,
      })
    ).toEqual({
      selectedId: "wp-1",
      wallpapers: [wallpaper, secondWallpaper],
      fit: "stretch",
      slideshowEnabled: true,
      slideshowIntervalMs: 60_000,
    })

    expect(
      normalizeWallpapersData({
        selectedId: "wp-1",
        wallpapers: [wallpaper],
        fit: "contain",
        slideshowEnabled: true,
        slideshowIntervalMs: 60_000,
      })
    ).toEqual({
      selectedId: "wp-1",
      wallpapers: [wallpaper],
      fit: "contain",
      slideshowEnabled: false,
      slideshowIntervalMs: 60_000,
    })

    expect(
      normalizeWallpapersData({
        selectedId: "wp-1",
        wallpapers: [],
        fit: "unknown",
        slideshowEnabled: true,
        slideshowIntervalMs: 1,
      })
    ).toEqual({
      selectedId: "default-system",
      wallpapers: [],
      fit: "cover",
      slideshowEnabled: false,
      slideshowIntervalMs: 30_000,
    })
  })
})
