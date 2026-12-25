import type { ResolvedTheme } from "@/lib/system/theme"

export type ConcreteBuiltinWallpaperId = "default-light" | "default-dark"
export type BuiltinWallpaperId = "default-system" | ConcreteBuiltinWallpaperId

/** Selection id that follows the active resolved theme. */
export const SYSTEM_WALLPAPER_ID = "default-system" satisfies BuiltinWallpaperId

export type BuiltinWallpaper = {
  id: ConcreteBuiltinWallpaperId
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

/** Built-in file wallpapers; the system option resolves to one of these. */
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

const THEME_DEFAULT_URLS: Record<ResolvedTheme, string> = {
  light: BUILTIN_WALLPAPERS[0].url,
  dark: BUILTIN_WALLPAPERS[1].url,
}

const BUILTIN_IDS = new Set<string>([
  SYSTEM_WALLPAPER_ID,
  ...BUILTIN_WALLPAPERS.map((wallpaper) => wallpaper.id),
])

/** Returns whether an id belongs to a built-in wallpaper option. */
export function isBuiltinWallpaperId(id: string): id is BuiltinWallpaperId {
  return BUILTIN_IDS.has(id)
}

/** Returns whether an id is the theme-following system wallpaper. */
export function isSystemWallpaperId(id: string) {
  return id === SYSTEM_WALLPAPER_ID
}

/** Looks up a concrete built-in wallpaper by id. */
export function getBuiltinWallpaper(id: string) {
  return BUILTIN_WALLPAPERS.find((wallpaper) => wallpaper.id === id)
}

/** Resolves the concrete built-in wallpaper that matches the active theme. */
export function getDefaultWallpaperId(
  theme: ResolvedTheme
): ConcreteBuiltinWallpaperId {
  return theme === "dark" ? "default-dark" : "default-light"
}

/** Returns the public URL of the theme's default built-in wallpaper. */
export function getDefaultWallpaperUrl(theme: ResolvedTheme) {
  return THEME_DEFAULT_URLS[theme]
}

/**
 * Resolves the stored selection to an option that still exists, falling back
 * to the theme-following default for null, missing, or unknown ids.
 */
export function normalizeSelectedWallpaperId(
  selectedId: string | null | undefined,
  wallpapers: UserWallpaper[]
): string {
  if (selectedId === SYSTEM_WALLPAPER_ID) return SYSTEM_WALLPAPER_ID
  if (
    selectedId &&
    (isBuiltinWallpaperId(selectedId) ||
      wallpapers.some((wallpaper) => wallpaper.id === selectedId))
  ) {
    return selectedId
  }
  return SYSTEM_WALLPAPER_ID
}

/**
 * Resolves the concrete wallpaper to render: the theme default for the system
 * option, otherwise the explicit built-in or user wallpaper selection.
 */
export function resolveWallpaperId(
  selectedId: string | null | undefined,
  wallpapers: UserWallpaper[],
  theme: ResolvedTheme
) {
  const normalized = normalizeSelectedWallpaperId(selectedId, wallpapers)
  if (isSystemWallpaperId(normalized)) {
    return getDefaultWallpaperId(theme)
  }
  return normalized
}
