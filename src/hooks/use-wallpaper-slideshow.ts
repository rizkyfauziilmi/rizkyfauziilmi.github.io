import * as React from "react"

import { useWallpapersStore } from "@/store/wallpapers"

/**
 * Runs the user-wallpaper slideshow while mounted. The timer follows the
 * persisted nextSlideAt target shared with the Settings countdown.
 */
export function useWallpaperSlideshow() {
  const enabled = useWallpapersStore((state) => state.slideshowEnabled)
  const nextSlideAt = useWallpapersStore((state) => state.nextSlideAt)
  const scheduleSlideshow = useWallpapersStore(
    (state) => state.scheduleSlideshow
  )
  const advanceSlideshow = useWallpapersStore((state) => state.advanceSlideshow)

  React.useEffect(() => {
    if (!enabled) return
    if (nextSlideAt === null) {
      scheduleSlideshow(Date.now())
      return
    }
    const delay = Math.max(0, nextSlideAt - Date.now())
    const timeout = window.setTimeout(() => {
      advanceSlideshow(Date.now())
    }, delay)
    return () => window.clearTimeout(timeout)
  }, [enabled, nextSlideAt, scheduleSlideshow, advanceSlideshow])
}
