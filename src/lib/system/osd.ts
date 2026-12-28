/** Canonical OSD event keys persisted in the settings store. */
export const OSD_EVENT_KEYS = [
  "volume",
  "musicVolume",
  "brightness",
  "media",
  "wifi",
  "bluetooth",
  "airplane",
  "nightLight",
  "caffeine",
  "theme",
  "fingerprint",
] as const

export type OsdEventKey = (typeof OSD_EVENT_KEYS)[number]

export type OsdEventVisibility = Record<OsdEventKey, boolean>

/** Every OSD event is visible by default. */
export const DEFAULT_OSD_EVENTS: OsdEventVisibility = {
  volume: true,
  musicVolume: true,
  brightness: true,
  media: true,
  wifi: true,
  bluetooth: true,
  airplane: true,
  nightLight: true,
  caffeine: true,
  theme: true,
  fingerprint: true,
}

/** Drops unknown keys and falls back to defaults for missing or corrupt flags. */
export function normalizeOsdEvents(value: unknown): OsdEventVisibility {
  const record =
    typeof value === "object" && value !== null
      ? (value as Record<string, unknown>)
      : {}
  const normalized = {} as OsdEventVisibility
  for (const key of OSD_EVENT_KEYS) {
    const flag = record[key]
    normalized[key] = typeof flag === "boolean" ? flag : DEFAULT_OSD_EVENTS[key]
  }
  return normalized
}
