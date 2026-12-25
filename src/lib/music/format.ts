/**
 * Formats seconds as `m:ss` (or `h:mm:ss` for hour-long durations), flooring
 * fractional seconds and clamping negative/invalid input to zero.
 */
export function formatMusicTime(seconds: number): string {
  const safe =
    typeof seconds === "number" && Number.isFinite(seconds) && seconds > 0
      ? Math.floor(seconds)
      : 0
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  const secs = safe % 60
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
  }
  return `${minutes}:${String(secs).padStart(2, "0")}`
}
