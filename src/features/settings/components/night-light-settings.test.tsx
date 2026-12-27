// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { NightLightSettings } from "@/features/settings/components/night-light-settings"
import type { NightLightLocation } from "@/lib/system/night-light"
import { useClockStore } from "@/store/clock"
import { useSettingsStore } from "@/store/settings"

const geoMock = vi.hoisted(() => ({
  requestCurrentLocation: vi.fn<() => Promise<NightLightLocation>>(),
}))

vi.mock("@/lib/system/geolocation", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/lib/system/geolocation")>()
  return {
    ...actual,
    requestCurrentLocation: geoMock.requestCurrentLocation,
  }
})

vi.mock("@/lib/system/solar", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/system/solar")>()
  return {
    ...actual,
    getSolarTimes: vi.fn(() => ({
      sunrise: new Date(2026, 0, 1, 5, 7),
      sunset: new Date(2026, 0, 1, 18, 45),
    })),
  }
})

type Deferred<T> = {
  promise: Promise<T>
  resolve: (value: T) => void
  reject: (reason?: unknown) => void
}

function getSliderInput(groupName: string) {
  const group = screen.getByRole("group", { name: groupName })
  const input = group.querySelector('input[type="range"]')
  if (!(input instanceof HTMLInputElement)) {
    throw new Error(`Missing range input for ${groupName}`)
  }
  return input
}

function getTimeTrigger(label: string) {
  return within(screen.getByRole("group", { name: label })).getByRole("button")
}

async function openTimePicker(label: string) {
  fireEvent.click(getTimeTrigger(label))
  await screen.findByRole("listbox", { name: "Hour" })
}

function pickTime(column: string, option: string) {
  const listbox = screen.getByRole("listbox", { name: column })
  fireEvent.click(within(listbox).getByRole("option", { name: option }))
}

function closeTimePicker() {
  fireEvent.click(screen.getByRole("button", { name: "OK" }))
}

function createDeferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe("NightLightSettings", () => {
  beforeEach(() => {
    geoMock.requestCurrentLocation.mockReset()
  })

  it("toggles night light and updates strength and color temperature", () => {
    render(<NightLightSettings />)

    expect(screen.getByRole("switch", { name: "Night Light" })).toHaveAttribute(
      "aria-checked",
      "false"
    )
    expect(screen.getByText("80%")).toBeInTheDocument()
    expect(screen.getByText("3500 K")).toBeInTheDocument()

    const preview = screen.getByRole("img", {
      name: "Night Light preview: 80% strength at 3500 K",
    })
    const overlay = preview.querySelector(
      '[data-slot="night-light-preview-overlay"]'
    ) as HTMLElement
    expect(overlay.style.opacity).toBe("0.8")
    const initialColor = overlay.style.backgroundColor
    expect(initialColor).toBeTruthy()
    expect(screen.getByText("80% · 3500 K")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("switch", { name: "Night Light" }))
    expect(useSettingsStore.getState().nightLight).toBe(true)

    fireEvent.change(getSliderInput("Strength"), {
      target: { value: "45" },
    })
    expect(useSettingsStore.getState().nightLightStrength).toBe(45)
    expect(screen.getByText("45%")).toBeInTheDocument()
    expect(overlay.style.opacity).toBe("0.45")

    fireEvent.change(getSliderInput("Color temperature"), {
      target: { value: "4200" },
    })
    expect(useSettingsStore.getState().nightLightTemperature).toBe(4200)
    expect(screen.getByText("4200 K")).toBeInTheDocument()
    expect(overlay.style.backgroundColor).not.toBe(initialColor)
    expect(
      screen.getByRole("img", {
        name: "Night Light preview: 45% strength at 4200 K",
      })
    ).toBeInTheDocument()
    expect(screen.getByText("45% · 4200 K")).toBeInTheDocument()
  })

  it("switches schedule modes and edits custom times with validation", async () => {
    const user = userEvent.setup()
    render(<NightLightSettings />)

    expect(screen.getByRole("button", { name: "Manual" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )

    await user.click(screen.getByRole("button", { name: "Custom schedule" }))
    expect(useSettingsStore.getState().nightLightSchedule).toBe("custom")
    expect(
      screen.getByRole("button", { name: "Custom schedule" })
    ).toHaveAttribute("aria-pressed", "true")

    expect(getTimeTrigger("Start")).toHaveTextContent("19:00")
    expect(getTimeTrigger("End")).toHaveTextContent("06:00")
    expect(
      screen.getByText("Times that pass midnight are supported.")
    ).toBeInTheDocument()

    await openTimePicker("Start")
    pickTime("Hour", "20")
    pickTime("Minute", "30")
    closeTimePicker()
    expect(useSettingsStore.getState()).toMatchObject({
      nightLightScheduleStart: "20:30",
      nightLightScheduleEnd: "06:00",
    })

    await openTimePicker("End")
    pickTime("Hour", "20")
    pickTime("Minute", "30")
    closeTimePicker()

    expect(useSettingsStore.getState()).toMatchObject({
      nightLightScheduleStart: "20:30",
      nightLightScheduleEnd: "20:30",
    })
    expect(screen.getByText("Invalid schedule")).toBeInTheDocument()
    expect(
      screen.getByText("Start and end times must be different.")
    ).toBeInTheDocument()

    await openTimePicker("End")
    pickTime("Hour", "07")
    pickTime("Minute", "15")
    closeTimePicker()
    expect(useSettingsStore.getState().nightLightScheduleEnd).toBe("07:15")
    expect(screen.queryByText("Invalid schedule")).not.toBeInTheDocument()
    expect(
      screen.getByText("Times that pass midnight are supported.")
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Manual" }))
    expect(useSettingsStore.getState().nightLightSchedule).toBe("manual")
    expect(geoMock.requestCurrentLocation).not.toHaveBeenCalled()
  })

  it("edits custom schedule times in the selected clock format", async () => {
    const user = userEvent.setup()
    useClockStore.setState({ timeFormat: "12h" })
    render(<NightLightSettings />)

    await user.click(screen.getByRole("button", { name: "Custom schedule" }))

    expect(getTimeTrigger("Start")).toHaveTextContent("7:00 PM")
    expect(getTimeTrigger("End")).toHaveTextContent("6:00 AM")

    await openTimePicker("Start")
    pickTime("Hour", "08")
    pickTime("AM/PM", "AM")
    expect(useSettingsStore.getState().nightLightScheduleStart).toBe("08:00")
    pickTime("AM/PM", "PM")
    closeTimePicker()
    expect(useSettingsStore.getState().nightLightScheduleStart).toBe("20:00")
    expect(getTimeTrigger("Start")).toHaveTextContent("8:00 PM")
    expect(screen.queryByText("Invalid schedule")).not.toBeInTheDocument()
  })

  it("requests location for sunset scheduling and shows the solar summary", async () => {
    const user = userEvent.setup()
    const deferred = createDeferred<NightLightLocation>()
    geoMock.requestCurrentLocation.mockReturnValue(deferred.promise)
    render(<NightLightSettings />)

    const sunsetButton = screen.getByRole("button", {
      name: "Sunset to Sunrise",
    })
    await user.click(sunsetButton)

    expect(geoMock.requestCurrentLocation).toHaveBeenCalledTimes(1)
    expect(screen.getByRole("status")).toHaveTextContent("Requesting location…")
    expect(sunsetButton).toBeDisabled()
    expect(useSettingsStore.getState().nightLightSchedule).toBe("manual")

    await act(async () => {
      deferred.resolve({ latitude: 1.5, longitude: 2.5 })
    })

    expect(useSettingsStore.getState()).toMatchObject({
      nightLightSchedule: "sunset-to-sunrise",
      nightLightLocation: { latitude: 1.5, longitude: 2.5 },
    })
    expect(sunsetButton).toBeEnabled()
    expect(sunsetButton).toHaveAttribute("aria-pressed", "true")
    expect(screen.getByText("Sunset 18:45 · Sunrise 05:07")).toBeInTheDocument()
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
    expect(screen.queryByText("Location required")).not.toBeInTheDocument()

    act(() => {
      useClockStore.getState().setShowSeconds(true)
    })
    expect(
      screen.getByText("Sunset 18:45:00 · Sunrise 05:07:00")
    ).toBeInTheDocument()
  })

  it("skips geolocation when a location is already stored", async () => {
    const user = userEvent.setup()
    useSettingsStore.setState({
      nightLightLocation: { latitude: 1.5, longitude: 2.5 },
    })
    render(<NightLightSettings />)

    await user.click(screen.getByRole("button", { name: "Sunset to Sunrise" }))

    expect(geoMock.requestCurrentLocation).not.toHaveBeenCalled()
    expect(useSettingsStore.getState().nightLightSchedule).toBe(
      "sunset-to-sunrise"
    )
    expect(screen.getByText("Sunset 18:45 · Sunrise 05:07")).toBeInTheDocument()
  })

  it("explains when sunset scheduling lacks a stored location", () => {
    useSettingsStore.setState({
      nightLightSchedule: "sunset-to-sunrise",
      nightLightLocation: null,
    })
    render(<NightLightSettings />)

    expect(screen.getByText("Location required")).toBeInTheDocument()
    expect(
      screen.getByText(
        "Location access is required to calculate sunrise and sunset."
      )
    ).toBeInTheDocument()
  })

  it("shows location errors and allows retrying", async () => {
    const user = userEvent.setup()
    geoMock.requestCurrentLocation
      .mockRejectedValueOnce(new Error("Permission denied"))
      .mockResolvedValueOnce({ latitude: 3, longitude: 4 })
    render(<NightLightSettings />)

    const sunsetButton = screen.getByRole("button", {
      name: "Sunset to Sunrise",
    })
    await user.click(sunsetButton)

    expect(screen.getByText("Location unavailable")).toBeInTheDocument()
    expect(screen.getByText("Permission denied")).toBeInTheDocument()
    expect(useSettingsStore.getState().nightLightSchedule).toBe("manual")

    await user.click(sunsetButton)
    expect(screen.queryByText("Location unavailable")).not.toBeInTheDocument()
    expect(useSettingsStore.getState().nightLightSchedule).toBe(
      "sunset-to-sunrise"
    )
  })

  it("uses the permission message for non-error rejections", async () => {
    const user = userEvent.setup()
    geoMock.requestCurrentLocation.mockRejectedValue("denied")
    render(<NightLightSettings />)

    await user.click(screen.getByRole("button", { name: "Sunset to Sunrise" }))

    expect(
      screen.getByText(
        "Location access is required to calculate sunrise and sunset."
      )
    ).toBeInTheDocument()
  })

  it("ignores resolved and rejected location requests after unmount", async () => {
    const user = userEvent.setup()
    const resolved = createDeferred<NightLightLocation>()
    geoMock.requestCurrentLocation.mockReturnValueOnce(resolved.promise)
    const first = render(<NightLightSettings />)

    await user.click(screen.getByRole("button", { name: "Sunset to Sunrise" }))
    first.unmount()
    await act(async () => {
      resolved.resolve({ latitude: 1, longitude: 2 })
    })
    expect(useSettingsStore.getState()).toMatchObject({
      nightLightSchedule: "manual",
      nightLightLocation: null,
    })

    const rejected = createDeferred<NightLightLocation>()
    geoMock.requestCurrentLocation.mockReturnValueOnce(rejected.promise)
    const second = render(<NightLightSettings />)
    await user.click(screen.getByRole("button", { name: "Sunset to Sunrise" }))
    second.unmount()
    await act(async () => {
      rejected.reject(new Error("late error"))
    })
    expect(useSettingsStore.getState().nightLightSchedule).toBe("manual")
  })
})
