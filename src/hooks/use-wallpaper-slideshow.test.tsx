// @vitest-environment jsdom
import { act, render } from "@testing-library/react"

import { useWallpaperSlideshow } from "@/hooks/use-wallpaper-slideshow"
import type { UserWallpaper } from "@/lib/wallpapers/catalog"
import { useWallpapersStore } from "@/store/wallpapers"

function Probe() {
  useWallpaperSlideshow()
  return null
}

const first: UserWallpaper = {
  id: "wp-1",
  name: "one.png",
  mime: "image/png",
  filename: "wp-1",
  size: 4,
  createdAt: 1,
}

const second: UserWallpaper = {
  id: "wp-2",
  name: "two.png",
  mime: "image/png",
  filename: "wp-2",
  size: 4,
  createdAt: 2,
}

describe("useWallpaperSlideshow", () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it("does not schedule a timer while slideshow is disabled", () => {
    vi.useFakeTimers()
    render(<Probe />)

    expect(vi.getTimerCount()).toBe(0)
  })

  it("schedules a missing due time, rotates user wallpapers, and cleans up on disable", () => {
    vi.useFakeTimers()
    vi.setSystemTime(10_000)
    useWallpapersStore.setState({
      wallpapers: [first, second],
      selectedId: "default-system",
      slideshowEnabled: true,
      slideshowIntervalMs: 30_000,
      nextSlideAt: null,
    })

    const { unmount } = render(<Probe />)

    expect(useWallpapersStore.getState()).toMatchObject({
      selectedId: "wp-1",
      nextSlideAt: 40_000,
    })
    expect(vi.getTimerCount()).toBe(1)

    act(() => {
      vi.advanceTimersByTime(30_000)
    })
    expect(useWallpapersStore.getState()).toMatchObject({
      selectedId: "wp-2",
      nextSlideAt: 70_000,
    })

    act(() => {
      vi.advanceTimersByTime(30_000)
    })
    expect(useWallpapersStore.getState()).toMatchObject({
      selectedId: "wp-1",
      nextSlideAt: 100_000,
    })

    act(() => {
      useWallpapersStore.setState({
        slideshowEnabled: false,
        nextSlideAt: null,
      })
    })
    expect(vi.getTimerCount()).toBe(0)
    unmount()
  })

  it("disables slideshow when only one user wallpaper remains", () => {
    vi.useFakeTimers()
    useWallpapersStore.setState({
      wallpapers: [first],
      selectedId: "wp-1",
      slideshowEnabled: true,
      nextSlideAt: null,
    })

    render(<Probe />)

    expect(useWallpapersStore.getState()).toMatchObject({
      slideshowEnabled: false,
      nextSlideAt: null,
      selectedId: "wp-1",
    })
    expect(vi.getTimerCount()).toBe(0)
  })

  it("disables slideshow when scheduling finds no user wallpapers", () => {
    vi.useFakeTimers()
    useWallpapersStore.setState({
      wallpapers: [],
      selectedId: "default-dark",
      slideshowEnabled: true,
      nextSlideAt: null,
    })

    render(<Probe />)

    expect(useWallpapersStore.getState()).toMatchObject({
      slideshowEnabled: false,
      nextSlideAt: null,
      selectedId: "default-dark",
    })
    expect(vi.getTimerCount()).toBe(0)
  })
})
