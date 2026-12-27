import { format } from "date-fns"

/** Maximum accepted custom date-format pattern length. */
export const MAX_DATE_FORMAT_LENGTH = 64

/** Default date-fns pattern used across the desktop and terminal. */
export const DEFAULT_DATE_FORMAT = "dd MMM yyyy"

export type DateFormatPreset = {
  id: string
  pattern: string
  /** Example output for 27 December 2026. */
  label: string
}

/** Built-in date-fns patterns offered in date-format settings. */
export const DATE_FORMAT_PRESETS: readonly DateFormatPreset[] = [
  { id: "day-month-year", pattern: "dd MMM yyyy", label: "27 Dec 2026" },
  { id: "day-month-year-short", pattern: "dd MMM yy", label: "27 Dec 26" },
  { id: "iso", pattern: "yyyy-MM-dd", label: "2026-12-27" },
  { id: "day-month-year-slash", pattern: "dd/MM/yyyy", label: "27/12/2026" },
  { id: "month-day-year-slash", pattern: "MM/dd/yyyy", label: "12/27/2026" },
  {
    id: "weekday-long",
    pattern: "EEEE, d MMMM yyyy",
    label: "Sunday, 27 December 2026",
  },
  {
    id: "weekday-short",
    pattern: "EEE, dd MMM yyyy",
    label: "Sun, 27 Dec 2026",
  },
]

export type DateFormatValidation =
  | { valid: true; pattern: string; error: null }
  | { valid: false; pattern: string; error: string }

const REFERENCE_DATE = new Date(2026, 11, 27, 9, 5, 7)
const OTHER_DATE = new Date(2025, 0, 2, 9, 5, 7)
const OTHER_TIME = new Date(2026, 11, 27, 20, 45, 7)
const OTHER_SECOND = new Date(2026, 11, 27, 9, 5, 42)

function hasControlCharacters(value: string) {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index)
    if (code <= 0x1f || code === 0x7f) return true
  }
  return false
}

function formatSamples(pattern: string) {
  try {
    return {
      reference: format(REFERENCE_DATE, pattern),
      otherDate: format(OTHER_DATE, pattern),
      otherTime: format(OTHER_TIME, pattern),
      otherSecond: format(OTHER_SECOND, pattern),
    }
  } catch {
    return null
  }
}

/**
 * Validates a custom date-fns date pattern. A valid pattern must be
 * non-empty, bounded, free of control characters, parse without errors,
 * include at least one date token, and exclude time tokens.
 */
export function validateDateFormat(value: string): DateFormatValidation {
  if (typeof value !== "string") {
    return { valid: false, pattern: "", error: "Enter a date format." }
  }
  if (hasControlCharacters(value)) {
    return {
      valid: false,
      pattern: value.trim(),
      error: "Date format cannot contain line breaks or control characters.",
    }
  }
  const pattern = value.trim()
  if (!pattern) {
    return { valid: false, pattern, error: "Enter a date format." }
  }
  if (pattern.length > MAX_DATE_FORMAT_LENGTH) {
    return {
      valid: false,
      pattern,
      error: `Date format must be ${MAX_DATE_FORMAT_LENGTH} characters or fewer.`,
    }
  }

  const samples = formatSamples(pattern)
  if (samples === null) {
    return {
      valid: false,
      pattern,
      error: "Use valid date-fns tokens, such as yyyy, MMM, dd, or EEE.",
    }
  }
  if (samples.reference === samples.otherDate) {
    return {
      valid: false,
      pattern,
      error: "Include at least one date token, such as yyyy, MMM, or dd.",
    }
  }
  if (
    samples.reference !== samples.otherTime ||
    samples.reference !== samples.otherSecond
  ) {
    return {
      valid: false,
      pattern,
      error: "Remove time tokens; use the time format setting instead.",
    }
  }
  return { valid: true, pattern, error: null }
}

/** Returns the trimmed pattern when valid, otherwise the default format. */
export function normalizeDateFormat(value: unknown): string {
  if (typeof value !== "string") return DEFAULT_DATE_FORMAT
  const result = validateDateFormat(value)
  return result.valid ? result.pattern : DEFAULT_DATE_FORMAT
}

/** Type guard for valid custom date-fns date patterns. */
export function isValidDateFormat(value: unknown): value is string {
  return typeof value === "string" && validateDateFormat(value).valid
}
