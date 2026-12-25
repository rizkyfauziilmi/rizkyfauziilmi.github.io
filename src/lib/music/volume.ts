const VOLUME_MIN = 0
const VOLUME_MAX = 100

/**
 * Returns a rounded 0-100 volume. Non-finite values fall back to `fallback`.
 */
export function sanitizeVolume(value: unknown, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback
  return Math.min(VOLUME_MAX, Math.max(VOLUME_MIN, Math.round(value)))
}

/**
 * Converts system and player volume percentages into one linear gain.
 * Both controls use a squared perceptual curve and multiply together, so
 * either slider at 0 silences playback and both at 100 reach unity gain.
 */
export function effectiveVolumeGain(
  systemVolume: number,
  playerVolume: number
): number {
  const system = sanitizeVolume(systemVolume, 0) / VOLUME_MAX
  const player = sanitizeVolume(playerVolume, 0) / VOLUME_MAX
  return system * system * player * player
}
