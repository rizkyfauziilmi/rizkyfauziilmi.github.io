export const WALLPAPER_FIT_IDS = [
  "cover",
  "contain",
  "stretch",
  "center",
  "tile",
] as const

export type WallpaperFit = (typeof WALLPAPER_FIT_IDS)[number]

export const DEFAULT_WALLPAPER_FIT: WallpaperFit = "cover"

export type WallpaperFitOption = {
  id: WallpaperFit
  label: string
  description: string
}

/** Supported wallpaper scaling modes shown in Appearance settings. */
export const WALLPAPER_FIT_OPTIONS: WallpaperFitOption[] = [
  {
    id: "cover",
    label: "Cover",
    description: "Fill the desktop and crop edges.",
  },
  {
    id: "contain",
    label: "Contain",
    description: "Show the whole image with empty space around it.",
  },
  {
    id: "stretch",
    label: "Stretch",
    description: "Stretch the image to fill the desktop.",
  },
  {
    id: "center",
    label: "Center",
    description: "Show the image at its original size in the center.",
  },
  {
    id: "tile",
    label: "Tile",
    description: "Repeat the image across the desktop.",
  },
]

export type WallpaperFitStyle = {
  backgroundSize: string
  backgroundRepeat: string
  backgroundPosition: string
}

const FIT_STYLES: Record<WallpaperFit, WallpaperFitStyle> = {
  cover: {
    backgroundSize: "cover",
    backgroundRepeat: "no-repeat",
    backgroundPosition: "center",
  },
  contain: {
    backgroundSize: "contain",
    backgroundRepeat: "no-repeat",
    backgroundPosition: "center",
  },
  stretch: {
    backgroundSize: "100% 100%",
    backgroundRepeat: "no-repeat",
    backgroundPosition: "center",
  },
  center: {
    backgroundSize: "auto",
    backgroundRepeat: "no-repeat",
    backgroundPosition: "center",
  },
  tile: {
    backgroundSize: "auto",
    backgroundRepeat: "repeat",
    backgroundPosition: "center",
  },
}

/** Returns whether a value is a supported wallpaper fit mode. */
export function isWallpaperFit(value: unknown): value is WallpaperFit {
  return (WALLPAPER_FIT_IDS as readonly unknown[]).includes(value)
}

/** Falls back to cover for missing or unsupported persisted fit values. */
export function normalizeWallpaperFit(value: unknown): WallpaperFit {
  return isWallpaperFit(value) ? value : DEFAULT_WALLPAPER_FIT
}

/** Returns background CSS values implementing a wallpaper fit mode. */
export function getWallpaperFitStyle(fit: WallpaperFit): WallpaperFitStyle {
  return FIT_STYLES[fit]
}
