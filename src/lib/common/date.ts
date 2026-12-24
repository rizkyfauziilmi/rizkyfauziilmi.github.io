import { format } from "date-fns"

export function formatTime(date: Date) {
  return format(date, "HH:mm:ss")
}

export function formatTriggerLabel(date: Date) {
  return format(date, "dd MMM, HH:mm")
}

export function formatSelectedDate(date: Date) {
  return format(date, "EEEE d MMMM yyyy")
}

export function formatSessionTime(date: Date) {
  return format(date, "h:mm a")
}

export function formatWeekdayName(date: Date) {
  return format(date, "EE")
}
