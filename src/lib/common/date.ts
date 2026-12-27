import { format } from "date-fns"

import type { TimeFormat } from "@/lib/system/os-clock"

const TIME_PATTERNS: Record<TimeFormat, string> = {
  "12h": "h:mm a",
  "24h": "HH:mm",
}

const TIME_SECONDS_PATTERNS: Record<TimeFormat, string> = {
  "12h": "h:mm:ss a",
  "24h": "HH:mm:ss",
}

/** Formats a clock time in the selected 12-hour or 24-hour format. */
export function formatClockTime(
  date: Date,
  timeFormat: TimeFormat = "24h",
  options: { seconds?: boolean } = {}
) {
  return format(
    date,
    options.seconds
      ? TIME_SECONDS_PATTERNS[timeFormat]
      : TIME_PATTERNS[timeFormat]
  )
}

/** Formats a date as a clock with seconds in the selected time format. */
export function formatTime(date: Date, timeFormat: TimeFormat = "24h") {
  return formatClockTime(date, timeFormat, { seconds: true })
}

/** Formats a compact date and time label for top-bar calendar triggers. */
export function formatTriggerLabel(date: Date, timeFormat: TimeFormat = "24h") {
  return format(date, `dd MMM, ${TIME_PATTERNS[timeFormat]}`)
}

/** Formats a full, human-readable date for the calendar selection heading. */
export function formatSelectedDate(date: Date) {
  return format(date, "EEEE d MMMM yyyy")
}

/** Formats a session action timestamp in the selected time format. */
export function formatSessionTime(date: Date, timeFormat: TimeFormat = "24h") {
  return formatClockTime(date, timeFormat)
}

/** Returns the short weekday label for a date. */
export function formatWeekdayName(date: Date) {
  return format(date, "EE")
}

/** Formats an ISO release timestamp as a calendar date, or an empty string. */
export function formatReleaseDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  return format(date, "d MMM yyyy")
}
