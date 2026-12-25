import * as React from "react"

import { getBuiltinWallpaper } from "@/lib/wallpapers/catalog"
import { readWallpaperFile } from "@/lib/wallpapers/opfs"
import { useWallpapersStore } from "@/store/wallpapers"

type LoadedWallpaperAsset = {
  filename: string
  url: string | null
}

export type WallpaperUrlState = {
  url: string | null
  loading: boolean
}

/**
 * Resolves a wallpaper id to a usable URL. Built-in wallpapers return their
 * public URL; user wallpapers load from OPFS into a revoked object URL.
 */
export function useWallpaperUrl(id: string | null): WallpaperUrlState {
  const builtin = id ? getBuiltinWallpaper(id) : undefined
  const filename = useWallpapersStore((state) =>
    id
      ? (state.wallpapers.find((wallpaper) => wallpaper.id === id)?.filename ??
        null)
      : null
  )
  const [asset, setAsset] = React.useState<LoadedWallpaperAsset | null>(null)

  React.useEffect(() => {
    if (builtin || !filename) return
    let cancelled = false
    let objectUrl: string | null = null

    void readWallpaperFile(filename)
      .then((blob) => {
        if (cancelled) return
        objectUrl = URL.createObjectURL(blob)
        setAsset({ filename, url: objectUrl })
      })
      .catch(() => {
        if (!cancelled) setAsset({ filename, url: null })
      })

    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
      setAsset((current) => (current?.filename === filename ? null : current))
    }
  }, [builtin, filename])

  if (builtin) {
    return { url: builtin.url, loading: false }
  }
  if (!filename) {
    return { url: null, loading: false }
  }
  if (asset?.filename === filename) {
    return { url: asset.url, loading: false }
  }
  return { url: null, loading: true }
}
