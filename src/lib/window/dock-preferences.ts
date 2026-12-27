/** Supported dock icon size presets. */
export const DOCK_ICON_SIZES = ["small", "medium", "large"] as const

export type DockIconSize = (typeof DOCK_ICON_SIZES)[number]

/** Measured icon and separator dimensions derived from a dock size preset. */
export type DockIconMetrics = {
  baseWidth: number
  maxWidth: number
  magnifyRange: number
  /** Vertical separator bar height above its bottom gap. */
  separatorHeight: number
  /** Gap between the separator and the dock content bottom edge. */
  separatorGap: number
}

/** Persisted dock behavior and appearance preferences. */
export type DockPreferences = {
  autoHide: boolean
  magnification: boolean
  iconSize: DockIconSize
}

export const DEFAULT_DOCK_PREFERENCES: DockPreferences = {
  autoHide: true,
  magnification: true,
  iconSize: "medium",
}

export const DOCK_ICON_METRICS: Record<DockIconSize, DockIconMetrics> = {
  small: {
    baseWidth: 36,
    maxWidth: 56,
    magnifyRange: 52,
    separatorHeight: 33,
    separatorGap: 3,
  },
  medium: {
    baseWidth: 44,
    maxWidth: 68,
    magnifyRange: 60,
    separatorHeight: 40,
    separatorGap: 4,
  },
  large: {
    baseWidth: 52,
    maxWidth: 80,
    magnifyRange: 68,
    separatorHeight: 47,
    separatorGap: 5,
  },
}

function normalizeBoolean(value: unknown, fallback: boolean) {
  return typeof value === "boolean" ? value : fallback
}

/** Returns whether a value is a supported dock icon size preset. */
export function isDockIconSize(value: unknown): value is DockIconSize {
  return (
    typeof value === "string" &&
    (DOCK_ICON_SIZES as readonly string[]).includes(value)
  )
}

/** Normalizes persisted dock preferences, falling back per missing field. */
export function normalizeDockPreferences(candidate: unknown): DockPreferences {
  const source =
    typeof candidate === "object" && candidate !== null
      ? (candidate as Partial<DockPreferences>)
      : {}
  return {
    autoHide: normalizeBoolean(
      source.autoHide,
      DEFAULT_DOCK_PREFERENCES.autoHide
    ),
    magnification: normalizeBoolean(
      source.magnification,
      DEFAULT_DOCK_PREFERENCES.magnification
    ),
    iconSize: isDockIconSize(source.iconSize)
      ? source.iconSize
      : DEFAULT_DOCK_PREFERENCES.iconSize,
  }
}
