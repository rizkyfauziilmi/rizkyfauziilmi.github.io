// @vitest-environment jsdom
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { ThemeProvider } from "@/components/theme-provider"
import { OnboardingScreen } from "@/features/onboarding/components/onboarding-screen"
import {
  CONFIRM_PASSWORD_MISMATCH_MESSAGE,
  CONFIRM_PASSWORD_REQUIRED_MESSAGE,
  NEW_PASSWORD_REQUIRED_MESSAGE,
  NEW_PASSWORD_TOO_SHORT_MESSAGE,
} from "@/lib/session/password"
import type { SolarCoordinates } from "@/lib/system/solar"
import type { UserWallpaper } from "@/lib/wallpapers/catalog"
import { useAuthStore } from "@/store/auth"
import { getClockNow, useClockStore } from "@/store/clock"
import { useSessionStore } from "@/store/session"
import { useSettingsStore } from "@/store/settings"
import { useWallpapersStore } from "@/store/wallpapers"

const RIZKY_HASH =
  "bd5da0062bd03ed3d2b9a87daa05d2a034fc564314280c2feb7ce5dcd91574c0"

const opfsMock = vi.hoisted(() => ({
  readWallpaperFile: vi.fn<(filename: string) => Promise<Blob>>(),
}))

const geoMock = vi.hoisted(() => ({
  requestCurrentLocation: vi.fn<() => Promise<SolarCoordinates>>(),
}))

vi.mock("@/lib/wallpapers/opfs", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/wallpapers/opfs")>()
  return { ...actual, readWallpaperFile: opfsMock.readWallpaperFile }
})

vi.mock("@/lib/system/geolocation", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/lib/system/geolocation")>()
  return {
    ...actual,
    requestCurrentLocation: geoMock.requestCurrentLocation,
  }
})

const wallpaper: UserWallpaper = {
  id: "wp-1",
  name: "banner.png",
  mime: "image/png",
  filename: "wp-file",
  size: 4,
  createdAt: 1,
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

function renderOnboarding(defaultTheme: "light" | "dark" = "light") {
  return render(
    <ThemeProvider
      defaultTheme={defaultTheme}
      disableTransitionOnChange={false}
    >
      <OnboardingScreen />
    </ThemeProvider>
  )
}

async function fillPasswordStep(
  user: ReturnType<typeof userEvent.setup>,
  password = "rizky0806",
  confirmPassword = password
) {
  const passwordInput = screen.getByLabelText("New password")
  const confirmInput = screen.getByLabelText("Confirm password")
  await user.clear(passwordInput)
  await user.type(passwordInput, password)
  await user.clear(confirmInput)
  await user.type(confirmInput, confirmPassword)
  await user.click(screen.getByRole("button", { name: "Next" }))
}

async function advanceToWifi(
  user: ReturnType<typeof userEvent.setup>,
  password = "rizky0806"
) {
  await fillPasswordStep(user, password)
  await user.click(screen.getByRole("button", { name: "Next" }))
  await user.click(screen.getByRole("button", { name: "Next" }))
}

describe("OnboardingScreen", () => {
  beforeEach(() => {
    window.localStorage.clear()
    document.documentElement.className = ""
    opfsMock.readWallpaperFile.mockReset()
    geoMock.requestCurrentLocation.mockReset()
    useSettingsStore.setState({
      wifi: true,
      wifiNetworkId: "kyranet",
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("renders the onboarding card over the wallpaper and turns Wi-Fi off on mount", async () => {
    renderOnboarding()

    expect(screen.getByText("Step 1 of 4")).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Create your password" })
    ).toBeInTheDocument()
    expect(screen.getByLabelText("New password")).toBeInTheDocument()
    expect(screen.getByLabelText("Confirm password")).toBeInTheDocument()
    expect(screen.queryByRole("list", { name: "Dock" })).not.toBeInTheDocument()

    await waitFor(() => {
      expect(useSettingsStore.getState()).toMatchObject({
        wifi: false,
        wifiNetworkId: null,
      })
    })
  })

  it("validates the password and confirmation with Zod through steps and back", async () => {
    const user = userEvent.setup()
    renderOnboarding()

    await user.click(screen.getByRole("button", { name: "Next" }))
    expect(screen.getByText(NEW_PASSWORD_REQUIRED_MESSAGE)).toBeInTheDocument()
    expect(
      screen.getByText(CONFIRM_PASSWORD_REQUIRED_MESSAGE)
    ).toBeInTheDocument()

    await user.type(screen.getByLabelText("New password"), "short")
    await user.click(screen.getByRole("button", { name: "Next" }))
    expect(screen.getByText(NEW_PASSWORD_TOO_SHORT_MESSAGE)).toBeInTheDocument()
    expect(
      screen.queryByText(NEW_PASSWORD_REQUIRED_MESSAGE)
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Show password" }))
    expect(screen.getByLabelText("New password")).toHaveAttribute(
      "type",
      "text"
    )
    await user.click(screen.getByRole("button", { name: "Hide password" }))
    expect(screen.getByLabelText("New password")).toHaveAttribute(
      "type",
      "password"
    )

    await user.click(
      screen.getByRole("button", { name: "Show confirm password" })
    )
    expect(screen.getByLabelText("Confirm password")).toHaveAttribute(
      "type",
      "text"
    )
    await user.click(
      screen.getByRole("button", { name: "Hide confirm password" })
    )
    expect(screen.getByLabelText("Confirm password")).toHaveAttribute(
      "type",
      "password"
    )

    await user.clear(screen.getByLabelText("New password"))
    await user.type(screen.getByLabelText("New password"), "rizky0806")
    await user.type(screen.getByLabelText("Confirm password"), "different")
    await user.click(screen.getByRole("button", { name: "Next" }))
    expect(
      screen.getByText(CONFIRM_PASSWORD_MISMATCH_MESSAGE)
    ).toBeInTheDocument()

    await user.clear(screen.getByLabelText("Confirm password"))
    await user.type(screen.getByLabelText("Confirm password"), "rizky0806")
    await user.click(screen.getByRole("button", { name: "Next" }))

    expect(screen.getByText("Step 2 of 4")).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Choose your theme" })
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Back" }))
    expect(
      screen.getByRole("heading", { name: "Create your password" })
    ).toBeInTheDocument()
    expect(screen.getByLabelText("New password")).toHaveValue("rizky0806")
  })

  it("selects a theme, skips Wi-Fi, and finishes onboarding offline", async () => {
    const user = userEvent.setup()
    renderOnboarding()

    await fillPasswordStep(user)
    expect(screen.getByRole("button", { name: "Light" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )
    await user.click(screen.getByRole("button", { name: "Dark" }))
    expect(screen.getByRole("button", { name: "Dark" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )
    expect(window.localStorage.getItem("theme")).toBe("dark")
    expect(document.documentElement).toHaveClass("dark")

    await user.click(screen.getByRole("button", { name: "Next" }))
    expect(screen.getByText("Step 3 of 4")).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Date & time" })
    ).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Next" }))
    expect(screen.getByText("Step 4 of 4")).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Connect to Wi-Fi" })
    ).toBeInTheDocument()

    expect(
      screen.getByRole("button", { name: "Skip for now" })
    ).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Skip for now" }))

    await waitFor(() => {
      expect(useAuthStore.getState().onboarded).toBe(true)
    })
    expect(useAuthStore.getState().passwordHash).toBe(RIZKY_HASH)
    expect(useSessionStore.getState().screen).toBe("desktop")
    expect(useSettingsStore.getState()).toMatchObject({
      wifi: false,
      wifiNetworkId: null,
    })
    expect(window.localStorage.getItem("theme")).toBe("dark")
  })

  it("enables the automatic theme and keeps it after finishing onboarding", async () => {
    const user = userEvent.setup()
    const day = new Date(2026, 2, 20, 12)
    const longitude = -day.getTimezoneOffset() / 4
    useClockStore.getState().setManualTime(day)
    geoMock.requestCurrentLocation.mockResolvedValueOnce({
      latitude: 0,
      longitude,
    })
    renderOnboarding()

    await fillPasswordStep(user)
    const autoTheme = screen.getByRole("switch", {
      name: "Automatic theme",
    })
    expect(autoTheme).toHaveAttribute("aria-checked", "false")

    await user.click(autoTheme)

    await waitFor(() =>
      expect(window.localStorage.getItem("theme")).toBe("sunrise-to-sunset")
    )
    expect(autoTheme).toHaveAttribute("aria-checked", "true")
    expect(useSettingsStore.getState().solarLocation).toEqual({
      latitude: 0,
      longitude,
    })
    expect(screen.getByRole("button", { name: "Light" })).toHaveAttribute(
      "aria-pressed",
      "false"
    )
    expect(screen.getByRole("button", { name: "Dark" })).toHaveAttribute(
      "aria-pressed",
      "false"
    )
    expect(screen.getByText(/^Sunset .* · Sunrise /)).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Next" }))
    await user.click(screen.getByRole("button", { name: "Next" }))
    await user.click(screen.getByRole("button", { name: "Skip for now" }))

    await waitFor(() => {
      expect(useAuthStore.getState().onboarded).toBe(true)
    })
    expect(window.localStorage.getItem("theme")).toBe("sunrise-to-sunset")
  })

  it("keeps the previous theme when automatic theme geolocation fails", async () => {
    const user = userEvent.setup()
    geoMock.requestCurrentLocation.mockRejectedValueOnce(
      new Error("Permission denied")
    )
    window.localStorage.setItem("theme", "dark")
    renderOnboarding()

    await fillPasswordStep(user)
    const autoTheme = screen.getByRole("switch", {
      name: "Automatic theme",
    })
    await user.click(autoTheme)

    expect(await screen.findByText("Location unavailable")).toBeInTheDocument()
    expect(screen.getByText("Permission denied")).toBeInTheDocument()
    expect(window.localStorage.getItem("theme")).toBe("dark")
    expect(useSettingsStore.getState().solarLocation).toBeNull()
    expect(autoTheme).toHaveAttribute("aria-checked", "false")
    expect(screen.getByRole("button", { name: "Dark" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )
  })

  it("keeps a manual theme chosen while automatic theme geolocation is pending", async () => {
    const user = userEvent.setup()
    const pending = deferred<SolarCoordinates>()
    geoMock.requestCurrentLocation.mockReturnValueOnce(pending.promise)
    renderOnboarding()

    await fillPasswordStep(user)
    await user.click(screen.getByRole("switch", { name: "Automatic theme" }))
    expect(screen.getByRole("status")).toHaveTextContent("Requesting location…")

    await user.click(screen.getByRole("button", { name: "Light" }))
    expect(window.localStorage.getItem("theme")).toBe("light")
    expect(screen.queryByRole("status")).not.toBeInTheDocument()

    await act(async () => {
      pending.resolve({ latitude: 0, longitude: 0 })
      await pending.promise
    })

    expect(window.localStorage.getItem("theme")).toBe("light")
    expect(useSettingsStore.getState().solarLocation).toBeNull()
    expect(
      screen.getByRole("switch", { name: "Automatic theme" })
    ).toHaveAttribute("aria-checked", "false")
  })

  it("keeps date and time choices as a draft until Next and commits them atomically", async () => {
    const user = userEvent.setup()
    renderOnboarding()

    await fillPasswordStep(user)
    await user.click(screen.getByRole("button", { name: "Next" }))

    expect(screen.getByText("Step 3 of 4")).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Date & time" })
    ).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "24-hour" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )
    expect(screen.getByRole("button", { name: "Automatic" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )
    expect(useClockStore.getState()).toMatchObject({
      timeFormat: "24h",
      showSeconds: false,
      dateFormat: "dd MMM yyyy",
      clockMode: "automatic",
      manualOffsetMs: 0,
    })
    expect(screen.getByLabelText("Custom format")).toHaveValue("dd MMM yyyy")
    expect(
      screen.getByRole("switch", { name: "Show seconds" })
    ).toHaveAttribute("aria-checked", "false")

    await user.click(screen.getByRole("button", { name: "12-hour" }))
    await user.click(screen.getByRole("switch", { name: "Show seconds" }))
    await user.click(screen.getByRole("button", { name: "Manual" }))
    fireEvent.click(
      within(screen.getByRole("group", { name: "Time" })).getByRole("button")
    )
    const hourList = await screen.findByRole("listbox", { name: "Hour" })
    fireEvent.click(within(hourList).getByRole("option", { name: "08" }))
    fireEvent.click(
      within(screen.getByRole("listbox", { name: "Minute" })).getByRole(
        "option",
        { name: "45" }
      )
    )
    fireEvent.click(
      within(screen.getByRole("listbox", { name: "AM/PM" })).getByRole(
        "option",
        { name: "PM" }
      )
    )
    fireEvent.click(screen.getByRole("button", { name: "OK" }))
    fireEvent.change(screen.getByLabelText("Custom format"), {
      target: { value: "yyyy-MM-dd" },
    })

    expect(
      screen.getByText(/\d{4}-\d{2}-\d{2}, 8:45:00 PM/)
    ).toBeInTheDocument()
    expect(useClockStore.getState()).toMatchObject({
      timeFormat: "24h",
      showSeconds: false,
      dateFormat: "dd MMM yyyy",
      clockMode: "automatic",
      manualOffsetMs: 0,
    })

    await user.click(screen.getByRole("button", { name: "Back" }))
    expect(
      screen.getByRole("heading", { name: "Choose your theme" })
    ).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Next" }))

    expect(screen.getByRole("button", { name: "12-hour" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )
    expect(
      screen.getByRole("switch", { name: "Show seconds" })
    ).toHaveAttribute("aria-checked", "true")
    expect(screen.getByRole("button", { name: "Manual" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )
    expect(
      within(screen.getByRole("group", { name: "Time" })).getByRole("button")
    ).toHaveTextContent("8:45 PM")
    expect(screen.getByLabelText("Custom format")).toHaveValue("yyyy-MM-dd")
    expect(useClockStore.getState()).toMatchObject({
      dateFormat: "dd MMM yyyy",
      clockMode: "automatic",
    })

    await user.click(screen.getByRole("button", { name: "Next" }))

    expect(screen.getByText("Step 4 of 4")).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Connect to Wi-Fi" })
    ).toBeInTheDocument()
    expect(useClockStore.getState()).toMatchObject({
      timeFormat: "12h",
      showSeconds: true,
      dateFormat: "yyyy-MM-dd",
      clockMode: "manual",
    })
    const committed = new Date(getClockNow())
    expect(committed.getHours()).toBe(20)
    expect(committed.getMinutes()).toBe(45)

    await user.click(screen.getByRole("button", { name: "Back" }))
    expect(screen.getByText("Step 3 of 4")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Automatic" }))
    await user.click(screen.getByRole("button", { name: "Next" }))

    expect(useClockStore.getState()).toMatchObject({
      timeFormat: "12h",
      showSeconds: true,
      dateFormat: "yyyy-MM-dd",
      clockMode: "automatic",
      manualOffsetMs: 0,
    })
    expect(
      screen.getByRole("heading", { name: "Connect to Wi-Fi" })
    ).toBeInTheDocument()
  })

  it("connects Wi-Fi and keeps it when finishing setup", async () => {
    const user = userEvent.setup()
    renderOnboarding()

    await advanceToWifi(user)
    await user.click(screen.getByLabelText("Connect to KyraNet"))
    await waitFor(() => {
      expect(useSettingsStore.getState()).toMatchObject({
        wifi: true,
        wifiNetworkId: "kyranet",
      })
    })
    expect(
      screen.queryByRole("button", { name: "Skip for now" })
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Finish setup" }))

    await waitFor(() => {
      expect(useAuthStore.getState().onboarded).toBe(true)
    })
    expect(useSettingsStore.getState()).toMatchObject({
      wifi: true,
      wifiNetworkId: "kyranet",
    })
    expect(window.localStorage.getItem("theme")).toBe("light")
  })

  it("finishes offline when no network was connected", async () => {
    const user = userEvent.setup()
    renderOnboarding()

    await advanceToWifi(user)
    expect(useSettingsStore.getState().wifi).toBe(false)
    await user.click(screen.getByRole("button", { name: "Finish setup" }))

    await waitFor(() => {
      expect(useAuthStore.getState().onboarded).toBe(true)
    })
    expect(useSettingsStore.getState()).toMatchObject({
      wifi: false,
      wifiNetworkId: null,
    })
  })

  it("shows a failure and lets the user retry with the existing password", async () => {
    const user = userEvent.setup()
    useAuthStore.setState({ passwordHash: RIZKY_HASH, onboarded: false })
    renderOnboarding()

    await advanceToWifi(user, "wrong-password")
    await user.click(screen.getByRole("button", { name: "Finish setup" }))

    expect(await screen.findByText("Setup failed")).toBeInTheDocument()
    expect(screen.getByText("Incorrect password")).toBeInTheDocument()
    expect(useAuthStore.getState().onboarded).toBe(false)

    await user.click(screen.getByRole("button", { name: "Back" }))
    await user.click(screen.getByRole("button", { name: "Back" }))
    await user.click(screen.getByRole("button", { name: "Back" }))
    await fillPasswordStep(user, "rizky0806")
    await user.click(screen.getByRole("button", { name: "Next" }))
    await user.click(screen.getByRole("button", { name: "Next" }))
    await user.click(screen.getByRole("button", { name: "Finish setup" }))

    await waitFor(() => {
      expect(useAuthStore.getState().onboarded).toBe(true)
    })
  })

  it("shows a fallback error for non-Error failures and allows retrying", async () => {
    const user = userEvent.setup()
    const originalUnlock = useSessionStore.getState().unlock
    const unlock = vi
      .fn()
      .mockRejectedValueOnce("boom")
      .mockImplementation(originalUnlock)
    useSessionStore.setState({ unlock })
    renderOnboarding()

    await advanceToWifi(user)
    await user.click(screen.getByRole("button", { name: "Finish setup" }))

    expect(
      await screen.findByText("Could not finish setup. Try again.")
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Finish setup" }))
    await waitFor(() => {
      expect(useAuthStore.getState().onboarded).toBe(true)
    })
    expect(unlock).toHaveBeenCalledTimes(2)
  })

  it("ignores finish failures that settle after unmount", async () => {
    const user = userEvent.setup()
    const pending = deferred<void>()
    const unlock = vi.fn(() => pending.promise)
    useSessionStore.setState({ unlock })
    const { unmount } = renderOnboarding()

    await advanceToWifi(user)
    await user.click(screen.getByRole("button", { name: "Finish setup" }))
    await waitFor(() => expect(unlock).toHaveBeenCalledTimes(1))
    unmount()
    await act(async () => {
      pending.reject(new Error("late"))
      await pending.promise.catch(() => undefined)
    })

    expect(useAuthStore.getState().onboarded).toBe(false)
  })

  it("previews the selected user wallpaper while loading and falls back when missing", async () => {
    const createObjectURL = vi.fn(() => "blob:custom")
    const revokeObjectURL = vi.fn()
    vi.stubGlobal("URL", {
      ...URL,
      createObjectURL,
      revokeObjectURL,
    })
    useWallpapersStore.setState({
      selectedId: "wp-1",
      wallpapers: [wallpaper],
    })
    const pending = deferred<Blob>()
    opfsMock.readWallpaperFile.mockReturnValue(pending.promise)

    const first = renderOnboarding()
    const user = userEvent.setup()
    await fillPasswordStep(user, "rizky0806")
    expect(screen.getByText("Step 2 of 4")).toBeInTheDocument()
    expect(
      first.container.querySelector('[data-slot="skeleton"]')
    ).not.toBeNull()

    await act(async () => {
      pending.resolve(new Blob(["x"]))
      await pending.promise
    })
    await waitFor(() =>
      expect(opfsMock.readWallpaperFile).toHaveBeenCalledWith("wp-file")
    )
    first.unmount()
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:custom")

    opfsMock.readWallpaperFile.mockRejectedValue(new Error("missing"))
    const callsBefore = opfsMock.readWallpaperFile.mock.calls.length
    const second = renderOnboarding()
    const secondUser = userEvent.setup()
    await fillPasswordStep(secondUser, "rizky0806")
    await waitFor(() =>
      expect(opfsMock.readWallpaperFile.mock.calls.length).toBeGreaterThan(
        callsBefore
      )
    )
    expect(screen.getByText("Step 2 of 4")).toBeInTheDocument()
    second.unmount()
  })
})
