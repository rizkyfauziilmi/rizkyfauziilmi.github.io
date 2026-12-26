import { getTrack, TRACK_IDS } from "@/lib/music/tracks"

/** Repeat behavior for natural track endings. Queue navigation always wraps. */
export type RepeatMode = "off" | "once" | "full"

/** Order used when cycling the repeat control. */
export const REPEAT_MODES: RepeatMode[] = ["off", "once", "full"]

/** Returns whether a persisted value is a supported repeat mode. */
export function isRepeatMode(value: unknown): value is RepeatMode {
  return value === "off" || value === "once" || value === "full"
}

/**
 * Normalizes repeat modes, migrating the legacy `one` mode to `full` and
 * treating legacy queue-repeat modes (`all`) as the default `off`.
 */
export function normalizeRepeatMode(value: unknown): RepeatMode {
  if (value === "one") return "full"
  return isRepeatMode(value) ? value : "off"
}

/** Advances the repeat control `off -> once -> full -> off`. */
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
 * Shuffles a copy of the queue with an injectable random source. The active
 * track is not treated specially; use `shuffleQueueKeepingCurrent` when the
 * currently playing track must stay first.
 */
export function shuffleQueue(
  queue: string[],
  random: () => number = Math.random
): string[] {
  const rest = [...queue]
  const shuffled: string[] = []
  while (rest.length > 0) {
    const raw = Math.floor(random() * rest.length)
    const index = Math.min(rest.length - 1, Math.max(0, raw))
    shuffled.push(rest.splice(index, 1)[0])
  }
  return shuffled
}

/**
 * Shuffles a queue while keeping the active track first so enabling shuffle
 * never interrupts what is currently playing.
 */
export function shuffleQueueKeepingCurrent(
  queue: string[],
  currentId: string,
  random: () => number = Math.random
): string[] {
  const rest = queue.filter((id) => id !== currentId)
  const shuffled = shuffleQueue(rest, random)
  return currentId && queue.includes(currentId)
    ? [currentId, ...shuffled]
    : shuffled
}

/**
 * Builds a fresh shuffle order for the next playback cycle. When the queue has
 * more than one track, the track that just finished is kept away from the
 * first slot so a new cycle does not immediately repeat it.
 */
export function shuffleQueueForNextCycle(
  queue: string[],
  avoidFirstId: string,
  random: () => number = Math.random
): string[] {
  const shuffled = shuffleQueue(queue, random)
  if (shuffled.length > 1 && shuffled[0] === avoidFirstId) {
    const raw = Math.floor(random() * (shuffled.length - 1))
    const index = Math.min(shuffled.length - 1, Math.max(1, raw + 1))
    ;[shuffled[0], shuffled[index]] = [shuffled[index], shuffled[0]]
  }
  return shuffled
}

/** Restores catalog order for the tracks still present in a queue. */
export function restoreCatalogOrder(queue: string[]): string[] {
  const ids = new Set(queue)
  const ordered = TRACK_IDS.filter((id) => ids.has(id))
  return ordered.length > 0 ? ordered : [...TRACK_IDS]
}

/** Returns the next queue track, wrapping from the last track to the first. */
export function getNextTrackId(
  queue: string[],
  currentId: string
): string | null {
  const index = queue.indexOf(currentId)
  if (index < 0) return queue[0] ?? null
  if (index + 1 < queue.length) return queue[index + 1]
  return queue[0] ?? null
}

/**
 * Returns the previous queue track, wrapping from the first track to the last.
 */
export function getPreviousTrackId(queue: string[], currentId: string): string {
  const index = queue.indexOf(currentId)
  if (index < 0) return queue[queue.length - 1] ?? currentId
  if (index === 0) return queue[queue.length - 1] ?? currentId
  return queue[index - 1]
}
