/** Computed activity state and next boundary for an automatic schedule. */
export type ScheduleState = {
  active: boolean
  nextTransition: Date
}

/** Parses a 24-hour `HH:mm` string into minutes since midnight. */
export function parseClockTime(value: string) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value)
  if (!match) return null
  return Number(match[1]) * 60 + Number(match[2])
}

/** Returns whether both times are valid and differ by at least one minute. */
export function isCustomScheduleValid(start: string, end: string) {
  const startMinutes = parseClockTime(start)
  const endMinutes = parseClockTime(end)
  return (
    startMinutes !== null && endMinutes !== null && startMinutes !== endMinutes
  )
}

/** Returns whether a minute-of-day falls inside a daily schedule window. */
export function isWithinSchedule(
  nowMinutes: number,
  startMinutes: number,
  endMinutes: number
) {
  if (startMinutes === endMinutes) return false
  if (startMinutes < endMinutes) {
    return nowMinutes >= startMinutes && nowMinutes < endMinutes
  }
  return nowMinutes >= startMinutes || nowMinutes < endMinutes
}

function createBoundary(date: Date, minutes: number, dayOffset: number) {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + dayOffset,
    Math.floor(minutes / 60),
    minutes % 60
  )
}

/** Computes custom schedule activity and the next boundary after `now`. */
export function getCustomScheduleState(
  now: Date,
  start: string,
  end: string
): ScheduleState | null {
  const startMinutes = parseClockTime(start)
  const endMinutes = parseClockTime(end)
  if (
    startMinutes === null ||
    endMinutes === null ||
    startMinutes === endMinutes
  ) {
    return null
  }

  const nowMinutes = now.getHours() * 60 + now.getMinutes()
  const active = isWithinSchedule(nowMinutes, startMinutes, endMinutes)
  const transitions = [
    createBoundary(now, startMinutes, 0),
    createBoundary(now, endMinutes, 0),
    createBoundary(now, startMinutes, 1),
    createBoundary(now, endMinutes, 1),
  ]
    .filter((boundary) => boundary.getTime() > now.getTime())
    .sort((a, b) => a.getTime() - b.getTime())

  return { active, nextTransition: transitions[0] }
}
