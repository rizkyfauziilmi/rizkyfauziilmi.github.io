import {
  DEFAULT_DATE_FORMAT,
  normalizeDateFormat,
} from "@/lib/system/date-format"

export const TIME_FORMATS = ["12h", "24h"] as const

/** Display preference for clock times; stored and computed values stay 24-hour. */
export type TimeFormat = (typeof TIME_FORMATS)[number]

export type ClockMode = "automatic" | "manual"

export type ClockPreferences = {
  timeFormat: TimeFormat
  /** Whether clock displays include seconds. */
  showSeconds: boolean
  /** Validated date-fns pattern for calendar date displays. */
  dateFormat: string
  clockMode: ClockMode
  /** Constant offset added to the browser clock while manual mode is active. */
  manualOffsetMs: number
}

export const DEFAULT_CLOCK_PREFERENCES: ClockPreferences = {
  timeFormat: "24h",
  showSeconds: false,
  dateFormat: DEFAULT_DATE_FORMAT,
  clockMode: "automatic",
  manualOffsetMs: 0,
}

const MAX_DATE_TIME = 8.64e15

export function isTimeFormat(value: unknown): value is TimeFormat {
  return value === "12h" || value === "24h"
}

function isValidOffset(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    Math.abs(value) <= MAX_DATE_TIME
  )
}

/** Normalizes persisted clock fields; manual mode requires a valid offset. */
export function normalizeClockPreferences(value: unknown): ClockPreferences {
  const raw =
    typeof value === "object" && value !== null
      ? (value as Partial<ClockPreferences>)
      : {}
  const timeFormat = isTimeFormat(raw.timeFormat)
    ? raw.timeFormat
    : DEFAULT_CLOCK_PREFERENCES.timeFormat
  const showSeconds =
    typeof raw.showSeconds === "boolean"
      ? raw.showSeconds
      : DEFAULT_CLOCK_PREFERENCES.showSeconds
  const dateFormat = normalizeDateFormat(raw.dateFormat)
  if (raw.clockMode === "manual" && isValidOffset(raw.manualOffsetMs)) {
    return {
      timeFormat,
      showSeconds,
      dateFormat,
      clockMode: "manual",
      manualOffsetMs: raw.manualOffsetMs,
    }
  }
  return {
    timeFormat,
    showSeconds,
    dateFormat,
    clockMode: "automatic",
    manualOffsetMs: 0,
  }
}

/** Resolves the simulated OS wall clock from browser time and preferences. */
export function resolveClockNow(
  preferences: Pick<ClockPreferences, "clockMode" | "manualOffsetMs">,
  realNow = Date.now()
) {
  if (preferences.clockMode !== "manual" || !isValidOffset(realNow)) {
    return realNow
  }
  const resolved = realNow + preferences.manualOffsetMs
  return Number.isFinite(resolved) && Math.abs(resolved) <= MAX_DATE_TIME
    ? resolved
    : realNow
}

/** Returns the constant offset that makes `target` the current OS time. */
export function getManualOffset(target: Date, realNow = Date.now()) {
  const targetTime = target.getTime()
  if (
    !isValidOffset(targetTime) ||
    !isValidOffset(realNow) ||
    !Number.isFinite(targetTime - realNow)
  ) {
    return null
  }
  return targetTime - realNow
}

/** Parses a canonical 24-hour `HH:mm` value into clock parts. */
export function parseTimeValue(value: string) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value)
  if (!match) return null
  return { hour: Number(match[1]), minute: Number(match[2]) }
}

export type LocalDateTimeParts = {
  year: number
  /** 1-based month, matching the date picker and calendar conventions. */
  month: number
  day: number
  hour: number
  minute: number
}

/** Combines a selected local calendar day with a canonical `HH:mm` time. */
export function createLocalDateTimeFromDay(date: Date, time: string) {
  const parsed = parseTimeValue(time)
  if (!parsed || Number.isNaN(date.getTime())) return null
  return createLocalDateTime({
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
    hour: parsed.hour,
    minute: parsed.minute,
  })
}

/**
 * Builds a local Date from picker fields, rejecting rollovers such as 31 Feb.
 */
export function createLocalDateTime(parts: LocalDateTimeParts) {
  const { year, month, day, hour, minute } = parts
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    month < 1 ||
    month > 12 ||
    !Number.isInteger(day) ||
    day < 1 ||
    day > 31 ||
    !Number.isInteger(hour) ||
    hour < 0 ||
    hour > 23 ||
    !Number.isInteger(minute) ||
    minute < 0 ||
    minute > 59
  ) {
    return null
  }
  const date = new Date(year, month - 1, day, hour, minute, 0, 0)
  if (
    Number.isNaN(date.getTime()) ||
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day ||
    date.getHours() !== hour ||
    date.getMinutes() !== minute
  ) {
    return null
  }
  return date
}
