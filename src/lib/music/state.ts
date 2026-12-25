import {
  isRepeatMode,
  normalizeQueue,
  type RepeatMode,
} from "@/lib/music/queue"
import { getTrack, TRACK_IDS } from "@/lib/music/tracks"
import { sanitizeVolume } from "@/lib/music/volume"

/** Default player volume; independent from the system volume setting. */
export const DEFAULT_PLAYER_VOLUME = 80

/** Persisted music preferences and playback position. */
export type MusicState = {
  active: boolean
  queue: string[]
  currentId: string
  position: number
  shuffle: boolean
  repeat: RepeatMode
  playerVolume: number
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

/** Clamps a position in seconds to the current track's valid range. */
export function clampPosition(position: number, trackDuration: number): number {
  const safe = Number.isFinite(position) ? position : 0
  const max = Math.max(0, trackDuration)
  const clamped = Math.min(max, Math.max(0, safe))
  // Preserve the exact duration so a finished track still equals the end.
  return clamped >= max ? max : Math.round(clamped * 100) / 100
}

/** Fresh inactive session with the first track and default player volume. */
export function createInitialMusicState(): MusicState {
  return {
    active: false,
    queue: [...TRACK_IDS],
    currentId: TRACK_IDS[0],
    position: 0,
    shuffle: false,
    repeat: "off",
    playerVolume: DEFAULT_PLAYER_VOLUME,
  }
}

/**
 * Sanitizes untrusted persisted music state: unknown/duplicate queue ids fall
 * back to the catalog, positions clamp to the active track, and volume is
 * normalized. Legacy fields such as `equalizer` are ignored.
 */
export function normalizeMusicState(value: unknown): MusicState {
  if (!isRecord(value)) return createInitialMusicState()
  const queue = normalizeQueue(value.queue)
  const currentId =
    typeof value.currentId === "string" && queue.includes(value.currentId)
      ? value.currentId
      : queue[0]
  const track = getTrack(currentId)
  const duration = track?.duration ?? 0
  return {
    active: value.active === true,
    queue,
    currentId,
    position:
      typeof value.position === "number"
        ? clampPosition(value.position, duration)
        : 0,
    shuffle: value.shuffle === true,
    repeat: isRepeatMode(value.repeat) ? value.repeat : "off",
    playerVolume: sanitizeVolume(value.playerVolume, DEFAULT_PLAYER_VOLUME),
  }
}
