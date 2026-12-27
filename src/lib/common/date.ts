import { format } from "date-fns"

import { DEFAULT_DATE_FORMAT } from "@/lib/system/date-format"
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

/** Formats a calendar date with the active date-fns pattern. */
export function formatDate(
  date: Date,
  dateFormat: string = DEFAULT_DATE_FORMAT
) {
  try {
    return format(date, dateFormat)
  } catch {
    return format(date, DEFAULT_DATE_FORMAT)
  }
}

/** Formats a compact date and time label for top-bar calendar triggers. */
export function formatTriggerLabel(
  date: Date,
  timeFormat: TimeFormat = "24h",
  dateFormat: string = DEFAULT_DATE_FORMAT,
  showSeconds = false
) {
  return `${formatDate(date, dateFormat)}, ${formatClockTime(date, timeFormat, {
    seconds: showSeconds,
  })}`
}

/** Formats a full, human-readable date for the calendar selection heading. */
export function formatSelectedDate(
  date: Date,
  dateFormat: string = DEFAULT_DATE_FORMAT
) {
  return formatDate(date, dateFormat)
}

/** Formats a session action timestamp in the selected time format. */
export function formatSessionTime(
  date: Date,
  timeFormat: TimeFormat = "24h",
  showSeconds = false
) {
  return formatClockTime(date, timeFormat, { seconds: showSeconds })
}

/** Returns the short weekday label for a date. */
export function formatWeekdayName(date: Date) {
  return format(date, "EE")
}

/** Formats an ISO release timestamp as a calendar date, or an empty string. */
export function formatReleaseDate(
  value: string,
  dateFormat: string = DEFAULT_DATE_FORMAT
): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  return formatDate(date, dateFormat)
}
