import {
  getCustomScheduleState,
  type ScheduleState,
} from "@/lib/system/schedule"
import { getSolarPhase, type SolarCoordinates } from "@/lib/system/solar"

/** Default night-light tint strength percentage. */
export const DEFAULT_NIGHT_LIGHT_STRENGTH = 80
/** Minimum night-light tint strength percentage. */
export const MIN_NIGHT_LIGHT_STRENGTH = 0
/** Maximum night-light tint strength percentage. */
export const MAX_NIGHT_LIGHT_STRENGTH = 100

/** Warmest accepted color temperature in Kelvin. */
export const MIN_NIGHT_LIGHT_TEMPERATURE = 2000
/** Neutral white color temperature in Kelvin. */
export const MAX_NIGHT_LIGHT_TEMPERATURE = 6500
/** Color temperature slider increment in Kelvin. */
export const NIGHT_LIGHT_TEMPERATURE_STEP = 100
/** Default warm color temperature in Kelvin. */
export const DEFAULT_NIGHT_LIGHT_TEMPERATURE = 3500

/** Default custom schedule start time (19:00). */
export const DEFAULT_NIGHT_LIGHT_START = "19:00"
/** Default custom schedule end time (06:00). */
export const DEFAULT_NIGHT_LIGHT_END = "06:00"

/** How night light activation is controlled. */
export type NightLightSchedule = "manual" | "sunset-to-sunrise" | "custom"

/** Clamps and rounds a strength percentage; invalid values use the default. */
export function clampNightLightStrength(value: number) {
  if (!Number.isFinite(value)) return DEFAULT_NIGHT_LIGHT_STRENGTH
  return Math.round(
    Math.min(
      MAX_NIGHT_LIGHT_STRENGTH,
      Math.max(MIN_NIGHT_LIGHT_STRENGTH, value)
    )
  )
}

/** Clamps a Kelvin value and snaps it to the nearest 100 K step. */
export function clampNightLightTemperature(value: number) {
  if (!Number.isFinite(value)) return DEFAULT_NIGHT_LIGHT_TEMPERATURE
  const clamped = Math.min(
    MAX_NIGHT_LIGHT_TEMPERATURE,
    Math.max(MIN_NIGHT_LIGHT_TEMPERATURE, value)
  )
  return (
    Math.round(clamped / NIGHT_LIGHT_TEMPERATURE_STEP) *
    NIGHT_LIGHT_TEMPERATURE_STEP
  )
}

/** Converts strength 0–100 into the overlay opacity fraction. */
export function getNightLightOpacity(strength: number) {
  return clampNightLightStrength(strength) / 100
}

function clampChannel(value: number) {
  return Math.min(255, Math.max(0, Math.round(value)))
}

/**
 * Approximates the sRGB color of a blackbody temperature between 2000 K and
 * 6500 K. 6500 K resolves to pure white so multiply blending stays neutral.
 */
export function kelvinToRgb(kelvin: number) {
  const temperature = clampNightLightTemperature(kelvin)
  if (temperature >= MAX_NIGHT_LIGHT_TEMPERATURE) {
    return { r: 255, g: 255, b: 255 }
  }

  const t = temperature / 100
  const r = 255
  const g = 99.4708025861 * Math.log(t) - 161.1195681661
  const b = 138.5177312231 * Math.log(t - 10) - 305.0447927307

  return {
    r: clampChannel(r),
    g: clampChannel(g),
    b: clampChannel(b),
  }
}

/** Returns a CSS RGB color for the night-light temperature. */
export function getNightLightColor(kelvin: number) {
  const { r, g, b } = kelvinToRgb(kelvin)
  return `rgb(${r} ${g} ${b})`
}

/** Resolves the active state and next transition for any schedule mode. */
export function getNightLightScheduleState(
  now: Date,
  schedule: NightLightSchedule,
  start: string,
  end: string,
  location: SolarCoordinates | null
): ScheduleState | null {
  if (schedule === "custom") {
    return getCustomScheduleState(now, start, end)
  }
  if (schedule === "sunset-to-sunrise") {
    if (!location) return null
    const solar = getSolarPhase(now, location)
    return solar
      ? {
          active: solar.phase === "night",
          nextTransition: solar.nextTransition,
        }
      : null
  }
  return null
}
