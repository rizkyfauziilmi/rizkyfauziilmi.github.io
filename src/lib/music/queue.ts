import { getTrack, TRACK_IDS } from "@/lib/music/tracks"

/** Repeat behavior for automatic track endings and queue boundaries. */
export type RepeatMode = "off" | "all" | "one"

/** Order used when cycling the repeat control. */
export const REPEAT_MODES: RepeatMode[] = ["off", "all", "one"]

/** Returns whether a persisted value is a supported repeat mode. */
export function isRepeatMode(value: unknown): value is RepeatMode {
  return value === "off" || value === "all" || value === "one"
}

/** Advances the repeat control `off -> all -> one -> off`. */
export function cycleRepeatMode(mode: RepeatMode): RepeatMode {
  return REPEAT_MODES[(REPEAT_MODES.indexOf(mode) + 1) % REPEAT_MODES.length]
}

/**
 * Removes unknown/duplicate track ids and falls back to the full catalog when
 * no playable ids remain.
 */
export function normalizeQueue(value: unknown): string[] {
  if (!Array.isArray(value)) return [...TRACK_IDS]
  const seen = new Set<string>()
  const queue: string[] = []
  for (const id of value) {
    if (typeof id !== "string" || seen.has(id) || !getTrack(id)) continue
    seen.add(id)
    queue.push(id)
  }
  return queue.length > 0 ? queue : [...TRACK_IDS]
}

/**
 * Shuffles a queue using an injectable random source. The active track stays
 * first so enabling shuffle never interrupts what is currently playing.
 */
export function shuffleQueueKeepingCurrent(
  queue: string[],
  currentId: string,
  random: () => number = Math.random
): string[] {
  const rest = queue.filter((id) => id !== currentId)
  const shuffled: string[] = []
  while (rest.length > 0) {
    const raw = Math.floor(random() * rest.length)
    const index = Math.min(rest.length - 1, Math.max(0, raw))
    shuffled.push(rest.splice(index, 1)[0])
  }
  return currentId && queue.includes(currentId)
    ? [currentId, ...shuffled]
    : shuffled
}

/** Restores catalog order for the tracks still present in a queue. */
export function restoreCatalogOrder(queue: string[]): string[] {
  const ids = new Set(queue)
  const ordered = TRACK_IDS.filter((id) => ids.has(id))
  return ordered.length > 0 ? ordered : [...TRACK_IDS]
}

/** Returns the next queue track, or `null` at the end unless wrap is enabled. */
export function getNextTrackId(
  queue: string[],
  currentId: string,
  wrap: boolean
): string | null {
  const index = queue.indexOf(currentId)
  if (index < 0) return queue[0] ?? null
  if (index + 1 < queue.length) return queue[index + 1]
  return wrap ? (queue[0] ?? null) : null
}

/**
 * Returns the previous queue track. At the first track this wraps when
 * `wrap` is true and otherwise restarts the current track.
 */
export function getPreviousTrackId(
  queue: string[],
  currentId: string,
  wrap: boolean
): string {
  const index = queue.indexOf(currentId)
  if (index < 0) return queue[queue.length - 1] ?? currentId
  if (index === 0) {
    if (!wrap) return currentId
    return queue[queue.length - 1] ?? currentId
  }
  return queue[index - 1]
}
