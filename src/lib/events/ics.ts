import {
  dateFromDateKey,
  dateKeyFromDate,
  parseCalendarEventDraft,
  type ImportedCalendarEvent,
} from "@/lib/events/events"
import type {
  CalendarSource,
  CalendarSourceParseResult,
  CalendarSourceRejection,
} from "@/lib/events/sources"

const DATE_PATTERN = /^(\d{4})(\d{2})(\d{2})$/
const DATE_TIME_PATTERN =
  /^(\d{4})(\d{2})(\d{2})T([01]\d|2[0-3])([0-5]\d)([0-5]\d)?(Z)?$/
const DURATION_PATTERN =
  /^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/
const RECURRENCE_PROPERTIES = new Set(["RRULE", "RDATE", "EXDATE"])

/** Maximum ICS input size accepted from untrusted calendar files (1 MB). */
export const MAX_ICS_FILE_BYTES = 1_000_000
/** Maximum unfolded lines accepted in an ICS file. */
export const MAX_ICS_LINES = 10_000
/** Maximum VEVENT entries accepted in one ICS file or import batch. */
export const MAX_ICS_EVENTS = 1_000

type IcsProperty = {
  name: string
  params: Record<string, string>
  value: string
}

type TimedMoment = {
  allDay: false
  date: string
  time: string
  instant: number | null
  timezone: string | null
}

type ParsedMoment =
  | {
      allDay: true
      date: string
      time: null
      instant: null
      timezone: null
    }
  | TimedMoment

function pad2(value: number) {
  return String(value).padStart(2, "0")
}

function localTimeKey(date: Date) {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`
}

function isValidIcsDate(year: number, month: number, day: number) {
  const date = new Date(year, month - 1, day)
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  )
}

function isValidTimeZone(value: string) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value })
    return true
  } catch {
    return false
  }
}

function timeZoneOffsetMs(instant: number, timeZone: string) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  })
  const parts = Object.fromEntries(
    formatter
      .formatToParts(new Date(instant))
      .map((part) => [part.type, part.value])
  )
  return (
    Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(parts.hour),
      Number(parts.minute),
      Number(parts.second)
    ) - instant
  )
}

function zonedWallTimeToInstant(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  timeZone: string
) {
  const wallTime = Date.UTC(year, month - 1, day, hour, minute, second)
  const firstGuess = wallTime - timeZoneOffsetMs(wallTime, timeZone)
  return wallTime - timeZoneOffsetMs(firstGuess, timeZone)
}

function momentFromInstant(instant: number, timeZone: string): ParsedMoment {
  const local = new Date(instant)
  return {
    allDay: false,
    date: dateKeyFromDate(local),
    time: localTimeKey(local),
    instant,
    timezone: timeZone,
  }
}

function parseIcsMoment(
  property: IcsProperty
): { ok: true; value: ParsedMoment } | { ok: false; error: string } {
  const value = property.value.trim()
  const valueType = property.params.VALUE?.toUpperCase()
  const tzid = property.params.TZID?.trim()
  const dateMatch = DATE_PATTERN.exec(value)
  if (valueType === "DATE" || dateMatch) {
    if (!dateMatch) return { ok: false, error: "Invalid event date." }
    const [, yearText, monthText, dayText] = dateMatch
    const year = Number(yearText)
    const month = Number(monthText)
    const day = Number(dayText)
    if (!isValidIcsDate(year, month, day)) {
      return { ok: false, error: "Invalid event date." }
    }
    return {
      ok: true,
      value: {
        allDay: true,
        date: `${yearText}-${monthText}-${dayText}`,
        time: null,
        instant: null,
        timezone: null,
      },
    }
  }

  const dateTimeMatch = DATE_TIME_PATTERN.exec(value)
  if (!dateTimeMatch) return { ok: false, error: "Invalid event date." }
  const [, yearText, monthText, dayText, hourText, minuteText, secondText] =
    dateTimeMatch
  const year = Number(yearText)
  const month = Number(monthText)
  const day = Number(dayText)
  if (!isValidIcsDate(year, month, day)) {
    return { ok: false, error: "Invalid event date." }
  }
  const hour = Number(hourText)
  const minute = Number(minuteText)
  const second = Number(secondText ?? "0")
  const date = `${yearText}-${monthText}-${dayText}`

  if (dateTimeMatch[7]) {
    return {
      ok: true,
      value: momentFromInstant(
        Date.UTC(year, month - 1, day, hour, minute, second),
        "UTC"
      ),
    }
  }
  if (tzid) {
    if (!isValidTimeZone(tzid)) {
      return { ok: false, error: `Unsupported timezone "${tzid}".` }
    }
    return {
      ok: true,
      value: momentFromInstant(
        zonedWallTimeToInstant(year, month, day, hour, minute, second, tzid),
        tzid
      ),
    }
  }
  return {
    ok: true,
    value: {
      allDay: false,
      date,
      time: `${hourText}:${minuteText}`,
      instant: null,
      timezone: null,
    },
  }
}

function parseDuration(value: string) {
  const match = DURATION_PATTERN.exec(value.trim().toUpperCase())
  if (!match) return null
  const [, weeks, days, hours, minutes, seconds] = match
  if (!weeks && !days && !hours && !minutes && !seconds) return null
  return {
    days: Number(weeks ?? 0) * 7 + Number(days ?? 0),
    minutes:
      Number(hours ?? 0) * 60 +
      Number(minutes ?? 0) +
      Math.round(Number(seconds ?? 0) / 60),
  }
}

function addDays(dateKey: string, days: number) {
  const date = dateFromDateKey(dateKey)
  date.setDate(date.getDate() + days)
  return dateKeyFromDate(date)
}

function endAfterDuration(start: TimedMoment, totalMinutes: number) {
  if (start.instant !== null) {
    const end = new Date(start.instant + totalMinutes * 60_000)
    return { date: dateKeyFromDate(end), time: localTimeKey(end) }
  }
  const [hours, minutes] = start.time.split(":").map(Number)
  const end = dateFromDateKey(start.date)
  end.setHours(hours, minutes + totalMinutes, 0, 0)
  return { date: dateKeyFromDate(end), time: localTimeKey(end) }
}

function unescapeText(value: string) {
  return value.replace(/\\([\\,;nN])/g, (_, escaped: string) =>
    escaped === "n" || escaped === "N" ? "\n" : escaped
  )
}

function indexOfUnquoted(value: string, separator: string) {
  let quoted = false
  for (let index = 0; index < value.length; index++) {
    const char = value[index]
    if (char === '"') quoted = !quoted
    else if (char === separator && !quoted) return index
  }
  return -1
}

function splitUnquoted(value: string, separator: string) {
  const parts: string[] = []
  let current = ""
  let quoted = false
  for (const char of value) {
    if (char === '"') quoted = !quoted
    if (char === separator && !quoted) {
      parts.push(current)
      current = ""
    } else {
      current += char
    }
  }
  parts.push(current)
  return parts
}

function parseContentLine(line: string): IcsProperty | null {
  const colonIndex = indexOfUnquoted(line, ":")
  if (colonIndex <= 0) return null
  const [rawName, ...rawParams] = splitUnquoted(line.slice(0, colonIndex), ";")
  const name = rawName.trim().toUpperCase()
  const params: Record<string, string> = {}
  for (const rawParam of rawParams) {
    const equalsIndex = rawParam.indexOf("=")
    if (equalsIndex <= 0) continue
    const paramName = rawParam.slice(0, equalsIndex).trim().toUpperCase()
    const rawValue = rawParam.slice(equalsIndex + 1).trim()
    params[paramName] =
      rawValue.startsWith('"') && rawValue.endsWith('"')
        ? rawValue.slice(1, -1)
        : rawValue
  }
  return { name, params, value: line.slice(colonIndex + 1) }
}

function parseEvent(
  properties: IcsProperty[],
  sourceId: string | null,
  updatedAt: string
):
  | { ok: true; event: ImportedCalendarEvent }
  | { ok: false; rejection: CalendarSourceRejection } {
  const findProperty = (name: string) =>
    properties.find((property) => property.name === name)
  const summary = findProperty("SUMMARY")?.value
  const title = summary ? unescapeText(summary) : ""
  const uid = findProperty("UID")?.value.trim() ?? ""
  const reject = (reason: string) => ({
    ok: false as const,
    rejection: { uid: uid || null, title: title || null, reason },
  })

  if (properties.some((property) => RECURRENCE_PROPERTIES.has(property.name))) {
    return reject("Recurring events are not supported.")
  }
  if (!uid) return reject("Event UID is missing.")
  if (uid.length > 256) return reject("Event UID is too long.")

  const startProperty = findProperty("DTSTART")
  if (!startProperty) return reject("Event start date is missing.")
  const start = parseIcsMoment(startProperty)
  if (!start.ok) return reject(start.error)

  const endProperty = findProperty("DTEND")
  const durationProperty = findProperty("DURATION")
  let endDate: string
  let startTime: string | null
  let endTime: string | null

  if (start.value.allDay) {
    startTime = null
    endTime = null
    if (endProperty) {
      const end = parseIcsMoment(endProperty)
      if (!end.ok) return reject(end.error)
      if (!end.value.allDay) {
        return reject("Event end date must be a date.")
      }
      endDate = addDays(end.value.date, -1)
      if (endDate < start.value.date) {
        return reject("Event end date must be after start date.")
      }
    } else if (durationProperty) {
      const duration = parseDuration(durationProperty.value)
      if (!duration || duration.minutes !== 0 || duration.days < 1) {
        return reject("Invalid event duration.")
      }
      endDate = addDays(start.value.date, duration.days - 1)
    } else {
      endDate = start.value.date
    }
  } else {
    startTime = start.value.time
    if (endProperty) {
      const end = parseIcsMoment(endProperty)
      if (!end.ok) return reject(end.error)
      if (end.value.allDay) {
        return reject("Event end time must be a date and time.")
      }
      endDate = end.value.date
      endTime = end.value.time
    } else if (durationProperty) {
      const duration = parseDuration(durationProperty.value)
      if (!duration) return reject("Invalid event duration.")
      const end = endAfterDuration(
        start.value,
        duration.days * 24 * 60 + duration.minutes
      )
      endDate = end.date
      endTime = end.time
    } else {
      endDate = start.value.date
      endTime = null
    }
  }

  const description = findProperty("DESCRIPTION")
  const draft = parseCalendarEventDraft({
    title,
    date: start.value.date,
    endDate,
    startTime,
    endTime,
    note: description ? unescapeText(description.value) : "",
  })
  if (!draft.ok) return reject(draft.error)

  return {
    ok: true,
    event: {
      ...draft.draft,
      source: "ics",
      uid,
      sourceId,
      timezone: start.value.timezone,
      updatedAt,
    },
  }
}

function parseIcsCalendar(
  input: string,
  sourceId: string | null
): CalendarSourceParseResult {
  if (input.length > MAX_ICS_FILE_BYTES) {
    return { ok: false, error: "This calendar file is too large." }
  }
  const lines = input.replace(/\r?\n[ \t]/g, "").split(/\r?\n/)
  if (lines.length > MAX_ICS_LINES) {
    return { ok: false, error: "This calendar file has too many lines." }
  }
  const updatedAt = new Date().toISOString()
  const events: ImportedCalendarEvent[] = []
  const rejected: CalendarSourceRejection[] = []
  const stack: string[] = []
  let currentEvent: IcsProperty[] | null = null
  let sawCalendar = false
  let eventCount = 0

  for (const line of lines) {
    const property = parseContentLine(line)
    if (!property) continue

    if (property.name === "BEGIN") {
      const component = property.value.trim().toUpperCase()
      stack.push(component)
      if (component === "VCALENDAR") sawCalendar = true
      if (component === "VEVENT") {
        eventCount += 1
        if (eventCount > MAX_ICS_EVENTS) {
          return { ok: false, error: "This calendar file has too many events." }
        }
        currentEvent = []
      }
      continue
    }

    if (property.name === "END") {
      const component = property.value.trim().toUpperCase()
      stack.pop()
      if (component === "VEVENT" && currentEvent) {
        const result = parseEvent(currentEvent, sourceId, updatedAt)
        if (result.ok) events.push(result.event)
        else rejected.push(result.rejection)
        currentEvent = null
      }
      continue
    }

    if (currentEvent && stack[stack.length - 1] === "VEVENT") {
      currentEvent.push(property)
    }
  }

  if (!sawCalendar) {
    return { ok: false, error: "Not a valid ICS calendar file." }
  }
  if (eventCount === 0) {
    return { ok: false, error: "No events found in this calendar file." }
  }
  return { ok: true, events, rejected }
}

/**
 * Creates an ICS parser adapter for untrusted calendar file input. `sourceId`
 * identifies the imported file for duplicate detection on re-import.
 */
export function createIcsCalendarSource(
  sourceId: string | null = null
): CalendarSource {
  const normalizedSourceId = sourceId?.trim() || null
  return {
    source: "ics",
    sourceId: normalizedSourceId,
    parse: (input) => parseIcsCalendar(input, normalizedSourceId),
  }
}
