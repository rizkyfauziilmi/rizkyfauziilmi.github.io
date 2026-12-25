const VOLUME_MIN = 0
const VOLUME_MAX = 100
const SPECTRUM_SILENT_GAIN = 0.02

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

/**
 * Scales the visualizer height only near silence: gain at or above the small
 * threshold keeps bars at full height, while lower gain fades them to the
 * baseline so mute silences the bars.
 */
export function spectrumGainScale(gain: number): number {
  if (!Number.isFinite(gain) || gain <= 0) return 0
  return Math.min(1, gain / SPECTRUM_SILENT_GAIN)
}
