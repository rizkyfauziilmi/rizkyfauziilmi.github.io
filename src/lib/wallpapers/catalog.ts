import type { ResolvedTheme } from "@/lib/system/theme"

export type BuiltinWallpaperId = "default-light" | "default-dark"

export type BuiltinWallpaper = {
  id: BuiltinWallpaperId
  label: string
  url: string
}

export type UserWallpaper = {
  id: string
  name: string
  mime: string
  filename: string
  size: number
  createdAt: number
}

/** Built-in wallpapers shown before any user uploads. */
export const BUILTIN_WALLPAPERS: [BuiltinWallpaper, BuiltinWallpaper] = [
  {
    id: "default-light",
    label: "Default Light",
    url: "/orb-light.webp",
  },
  {
    id: "default-dark",
    label: "Default Dark",
    url: "/orb-dark.png",
  },
]

const BUILTIN_IDS = new Set<string>(
  BUILTIN_WALLPAPERS.map((wallpaper) => wallpaper.id)
)

/** Returns whether an id belongs to a built-in wallpaper. */
export function isBuiltinWallpaperId(id: string): id is BuiltinWallpaperId {
  return BUILTIN_IDS.has(id)
}

/** Looks up built-in wallpaper metadata by id. */
export function getBuiltinWallpaper(id: string) {
  return BUILTIN_WALLPAPERS.find((wallpaper) => wallpaper.id === id)
}

/** Resolves the built-in wallpaper that matches the active theme. */
export function getDefaultWallpaperId(
  theme: ResolvedTheme
): BuiltinWallpaperId {
  return theme === "dark" ? "default-dark" : "default-light"
}

/**
 * Resolves the wallpaper to apply: an explicit selection when it still exists,
 * otherwise the default that follows the active theme.
 */
export function getActiveWallpaperId(
  selectedId: string | null,
  wallpapers: UserWallpaper[],
  theme: ResolvedTheme
) {
  if (
    selectedId &&
    (isBuiltinWallpaperId(selectedId) ||
      wallpapers.some((wallpaper) => wallpaper.id === selectedId))
  ) {
    return selectedId
  }
  return getDefaultWallpaperId(theme)
}
