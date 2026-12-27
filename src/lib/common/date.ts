import { format } from "date-fns"

/** Formats a date as a 24-hour clock with seconds (`HH:mm:ss`). */
export function formatTime(date: Date) {
  return format(date, "HH:mm:ss")
}

/** Formats a compact date and time label for top-bar calendar triggers. */
export function formatTriggerLabel(date: Date) {
  return format(date, "dd MMM, HH:mm")
}

/** Formats a full, human-readable date for the calendar selection heading. */
export function formatSelectedDate(date: Date) {
  return format(date, "EEEE d MMMM yyyy")
}

/** Formats a 12-hour clock time for session action timestamps. */
export function formatSessionTime(date: Date) {
  return format(date, "h:mm a")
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
