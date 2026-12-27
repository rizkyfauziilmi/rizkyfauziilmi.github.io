import { format } from "date-fns"

import {
  DATE_FORMAT_PRESETS,
  DEFAULT_DATE_FORMAT,
  MAX_DATE_FORMAT_LENGTH,
  isValidDateFormat,
  normalizeDateFormat,
  validateDateFormat,
} from "@/lib/system/date-format"

const SAMPLE_DATE = new Date(2026, 11, 27)

describe("date format helpers", () => {
  it("ships presets whose labels match their date-fns patterns", () => {
    expect(DEFAULT_DATE_FORMAT).toBe("dd MMM yyyy")
    expect(DATE_FORMAT_PRESETS.length).toBeGreaterThan(1)
    for (const preset of DATE_FORMAT_PRESETS) {
      expect(format(SAMPLE_DATE, preset.pattern)).toBe(preset.label)
      expect(validateDateFormat(preset.pattern)).toEqual({
        valid: true,
        pattern: preset.pattern,
        error: null,
      })
    }
  })

  it("accepts safe date patterns and trims surrounding whitespace", () => {
    expect(validateDateFormat("  EEEE, d MMMM yyyy  ")).toEqual({
      valid: true,
      pattern: "EEEE, d MMMM yyyy",
      error: null,
    })
    expect(validateDateFormat("'Day' dd/MM/yyyy")).toEqual({
      valid: true,
      pattern: "'Day' dd/MM/yyyy",
      error: null,
    })
  })

  it("rejects empty, control-character, and oversized patterns", () => {
    expect(validateDateFormat("")).toEqual({
      valid: false,
      pattern: "",
      error: "Enter a date format.",
    })
    expect(validateDateFormat("   ")).toEqual({
      valid: false,
      pattern: "",
      error: "Enter a date format.",
    })
    expect(validateDateFormat(null as unknown as string)).toEqual({
      valid: false,
      pattern: "",
      error: "Enter a date format.",
    })
    expect(validateDateFormat("dd\nMMM yyyy")).toMatchObject({
      valid: false,
      error: "Date format cannot contain line breaks or control characters.",
    })
    expect(validateDateFormat("y".repeat(MAX_DATE_FORMAT_LENGTH + 1))).toEqual({
      valid: false,
      pattern: "y".repeat(MAX_DATE_FORMAT_LENGTH + 1),
      error: `Date format must be ${MAX_DATE_FORMAT_LENGTH} characters or fewer.`,
    })
  })

  it("rejects invalid tokens, patterns without dates, and time tokens", () => {
    expect(validateDateFormat("YYYY")).toMatchObject({
      valid: false,
      error: "Use valid date-fns tokens, such as yyyy, MMM, dd, or EEE.",
    })
    expect(validateDateFormat("'literal'")).toMatchObject({
      valid: false,
      error: "Include at least one date token, such as yyyy, MMM, or dd.",
    })
    expect(validateDateFormat("yyyy-MM-dd HH:mm")).toMatchObject({
      valid: false,
      error: "Remove time tokens; use the time format setting instead.",
    })
    expect(validateDateFormat("yyyy-MM-dd ss")).toMatchObject({
      valid: false,
      error: "Remove time tokens; use the time format setting instead.",
    })
  })

  it("normalizes persisted values and guards validity", () => {
    expect(normalizeDateFormat("  yyyy-MM-dd ")).toBe("yyyy-MM-dd")
    expect(normalizeDateFormat("bad")).toBe(DEFAULT_DATE_FORMAT)
    expect(normalizeDateFormat(42)).toBe(DEFAULT_DATE_FORMAT)
    expect(isValidDateFormat("dd/MM/yyyy")).toBe(true)
    expect(isValidDateFormat("bad")).toBe(false)
    expect(isValidDateFormat(null)).toBe(false)
  })
})
