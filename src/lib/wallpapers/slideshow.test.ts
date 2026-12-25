import type { UserWallpaper } from "@/lib/wallpapers/catalog"
import {
  DEFAULT_SLIDESHOW_INTERVAL_MS,
  MIN_SLIDESHOW_WALLPAPERS,
  SLIDESHOW_INTERVAL_OPTIONS,
  canRunSlideshow,
  formatSlideshowCountdown,
  getNextSlideshowId,
  getSlideshowWallpaperIds,
  isSlideshowInterval,
  normalizeSlideshowInterval,
} from "@/lib/wallpapers/slideshow"

const userWallpapers: UserWallpaper[] = [
  {
    id: "wp-1",
    name: "one.png",
    mime: "image/png",
    filename: "wp-1",
    size: 4,
    createdAt: 1,
  },
  {
    id: "wp-2",
    name: "two.png",
    mime: "image/png",
    filename: "wp-2",
    size: 4,
    createdAt: 2,
  },
]

describe("wallpaper slideshow helpers", () => {
  it("offers preset intervals and normalizes unknown values", () => {
    expect(SLIDESHOW_INTERVAL_OPTIONS.map((option) => option.ms)).toEqual([
      15_000, 30_000, 60_000, 300_000, 900_000, 1_800_000,
    ])
    expect(DEFAULT_SLIDESHOW_INTERVAL_MS).toBe(30_000)
    expect(isSlideshowInterval(60_000)).toBe(true)
    expect(isSlideshowInterval(12_345)).toBe(false)
    expect(isSlideshowInterval("60000")).toBe(false)
    expect(normalizeSlideshowInterval(300_000)).toBe(300_000)
    expect(normalizeSlideshowInterval(12_345)).toBe(30_000)
    expect(normalizeSlideshowInterval(undefined)).toBe(30_000)
  })

  it("requires at least two user wallpapers to run a slideshow", () => {
    expect(MIN_SLIDESHOW_WALLPAPERS).toBe(2)
    expect(canRunSlideshow(0)).toBe(false)
    expect(canRunSlideshow(1)).toBe(false)
    expect(canRunSlideshow(2)).toBe(true)
    expect(canRunSlideshow(5)).toBe(true)
  })

  it("builds the slideshow queue from user wallpapers only", () => {
    expect(getSlideshowWallpaperIds(userWallpapers)).toEqual(["wp-1", "wp-2"])
    expect(getSlideshowWallpaperIds([])).toEqual([])
  })

  it("advances through eligible ids with wrap-around and fallback to first", () => {
    expect(getNextSlideshowId("wp-1", [])).toBeNull()
    expect(getNextSlideshowId("wp-1", ["wp-1", "wp-2"])).toBe("wp-2")
    expect(getNextSlideshowId("wp-2", ["wp-1", "wp-2"])).toBe("wp-1")
    expect(getNextSlideshowId("default-system", ["wp-1", "wp-2"])).toBe("wp-1")
    expect(getNextSlideshowId("wp-1", ["wp-1"])).toBe("wp-1")
  })

  it("formats countdown milliseconds as m:ss", () => {
    expect(formatSlideshowCountdown(-1000)).toBe("0:00")
    expect(formatSlideshowCountdown(0)).toBe("0:00")
    expect(formatSlideshowCountdown(500)).toBe("0:01")
    expect(formatSlideshowCountdown(59_000)).toBe("0:59")
    expect(formatSlideshowCountdown(60_000)).toBe("1:00")
    expect(formatSlideshowCountdown(3_661_000)).toBe("61:01")
  })
})
