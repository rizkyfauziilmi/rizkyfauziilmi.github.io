// @vitest-environment jsdom
import { act, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { AccountSessionSettings } from "@/features/settings/components/account-session-settings"
import { BatterySettings } from "@/features/settings/components/battery-settings"
import { CaffeineSettings } from "@/features/settings/components/caffeine-settings"
import { FingerprintSettings } from "@/features/settings/components/fingerprint-settings"
import { PowerSessionPage } from "@/features/settings/components/power-session-page"
import {
  FINGERPRINT_ENROLL_ERROR_MESSAGE,
  FINGERPRINT_UNSUPPORTED_MESSAGE,
} from "@/lib/session/fingerprint"
import { getDeviceName, USER } from "@/lib/session/profile"
import { useSessionStore } from "@/store/session"
import { useSettingsStore } from "@/store/settings"

type BatteryManagerLike = EventTarget & {
  level: number
  charging: boolean
}

type FingerprintSupportState = "checking" | "supported" | "unsupported"

const fingerprintMock = vi.hoisted(() => ({
  createFingerprintCredential: vi.fn<() => Promise<string>>(),
}))

vi.mock("@/lib/session/fingerprint", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/lib/session/fingerprint")>()
  return {
    ...actual,
    createFingerprintCredential: fingerprintMock.createFingerprintCredential,
  }
})

const supportMock = vi.hoisted(() => ({
  useFingerprintSupport: vi.fn<() => FingerprintSupportState>(),
}))

vi.mock("@/hooks/use-fingerprint-support", () => supportMock)

function createManager(level = 0.42, charging = true) {
  return Object.assign(new EventTarget(), { level, charging })
}

function setGetBattery(getBattery?: () => Promise<BatteryManagerLike>): void {
  const nav = navigator as Navigator & {
    getBattery?: () => Promise<BatteryManagerLike>
  }

  if (getBattery) {
    Object.defineProperty(nav, "getBattery", {
      configurable: true,
      value: getBattery,
    })
    return
  }

  delete nav.getBattery
}

async function renderPage() {
  const result = render(<PowerSessionPage />)
  await act(async () => {})
  return result
}

describe("Power & Session settings", () => {
  beforeEach(() => {
    supportMock.useFingerprintSupport.mockReset().mockReturnValue("supported")
    fingerprintMock.createFingerprintCredential.mockReset()
    setGetBattery(undefined)
  })

  afterEach(() => {
    setGetBattery(undefined)
  })

  it("renders every section and the battery unavailable fallback", async () => {
    supportMock.useFingerprintSupport.mockReturnValue("checking")
    const { container } = await renderPage()

    expect(
      screen.getByRole("heading", { name: "Power & Session" })
    ).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Battery" })).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Caffeine" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Auto-lock" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Password" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Unlock & security" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { name: "Account & session" })
    ).toBeInTheDocument()

    expect(
      screen.getByText("Battery status is not available in this browser.")
    ).toBeInTheDocument()
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Battery status is not available in this browser."
    )

    expect(screen.getByRole("button", { name: "15 minutes" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )
    expect(screen.getByRole("button", { name: "5 minutes" })).toHaveAttribute(
      "aria-pressed",
      "false"
    )
    expect(screen.getByRole("button", { name: "30 minutes" })).toHaveAttribute(
      "aria-pressed",
      "false"
    )
    expect(screen.getByRole("button", { name: "60 minutes" })).toHaveAttribute(
      "aria-pressed",
      "false"
    )

    expect(
      screen.getByText("Checking fingerprint support…")
    ).toBeInTheDocument()
    expect(
      screen.getByRole("switch", { name: "Fingerprint unlock" })
    ).toHaveAttribute("aria-disabled", "true")
    expect(screen.queryByText("Auto-lock paused")).not.toBeInTheDocument()

    expect(screen.getByText(USER.name)).toBeInTheDocument()
    expect(screen.getByText(USER.role)).toBeInTheDocument()
    expect(screen.getByText(getDeviceName())).toBeInTheDocument()
    expect(container.querySelector('[data-slot="avatar"]')).not.toBeNull()
  })

  it("shows a loading state until the battery status resolves", async () => {
    const manager = createManager(0.8, true)
    let resolveBattery!: (value: BatteryManagerLike) => void
    const pending = new Promise<BatteryManagerLike>((resolve) => {
      resolveBattery = resolve
    })
    setGetBattery(() => pending)

    render(<BatterySettings />)

    expect(screen.getByText("Checking battery status…")).toBeInTheDocument()
    expect(
      screen.queryByText("Battery status is not available in this browser.")
    ).not.toBeInTheDocument()

    await act(async () => {
      resolveBattery(manager)
      await pending
    })

    expect(await screen.findByText("Charging")).toBeInTheDocument()
    expect(screen.getByText("80%")).toBeInTheDocument()
  })

  it("shows live read-only battery level and charging state", async () => {
    const manager = createManager(0.42, true)
    setGetBattery(() => Promise.resolve(manager))

    const { container } = await renderPage()

    expect(await screen.findByText("Charging")).toBeInTheDocument()
    expect(screen.getByText("42%")).toBeInTheDocument()
    expect(container.querySelector(".lucide-battery-charging")).not.toBeNull()

    act(() => {
      manager.level = 0.2
      manager.charging = false
      manager.dispatchEvent(new Event("chargingchange"))
    })

    expect(screen.getByText("Not charging")).toBeInTheDocument()
    expect(screen.getByText("20%")).toBeInTheDocument()
    expect(container.querySelector(".lucide-battery-low")).not.toBeNull()
  })

  it("toggles caffeine and explains the auto-lock restart", async () => {
    const user = userEvent.setup()
    render(<CaffeineSettings />)
    await act(async () => {})

    const caffeineSwitch = screen.getByRole("switch", { name: "Caffeine" })
    expect(caffeineSwitch).toHaveAttribute("aria-checked", "false")
    expect(
      screen.getByText(
        "Turning Caffeine off starts the idle timer over from the beginning."
      )
    ).toBeInTheDocument()

    await user.click(caffeineSwitch)
    expect(useSettingsStore.getState().caffeine).toBe(true)
    expect(screen.getByText("Auto-lock paused")).toBeInTheDocument()

    await user.click(caffeineSwitch)
    expect(useSettingsStore.getState().caffeine).toBe(false)
    expect(screen.queryByText("Auto-lock paused")).not.toBeInTheDocument()
  })

  it("updates the persisted auto-lock duration from the minute choices", async () => {
    const user = userEvent.setup()
    await renderPage()

    const five = screen.getByRole("button", { name: "5 minutes" })
    await user.click(five)

    expect(useSettingsStore.getState().autoLockMinutes).toBe(5)
    expect(five).toHaveAttribute("aria-pressed", "true")
    expect(screen.getByRole("button", { name: "15 minutes" })).toHaveAttribute(
      "aria-pressed",
      "false"
    )

    await user.click(screen.getByRole("button", { name: "60 minutes" }))
    expect(useSettingsStore.getState().autoLockMinutes).toBe(60)
  })

  it("enrolls and disables fingerprint unlock through WebAuthn", async () => {
    const user = userEvent.setup()
    let resolveEnrollment!: (credentialId: string) => void
    const pending = new Promise<string>((resolve) => {
      resolveEnrollment = resolve
    })
    fingerprintMock.createFingerprintCredential.mockReturnValue(pending)

    render(<FingerprintSettings />)
    const fingerprintSwitch = screen.getByRole("switch", {
      name: "Fingerprint unlock",
    })
    expect(fingerprintSwitch).toHaveAttribute("aria-checked", "false")
    expect(fingerprintSwitch).not.toHaveAttribute("aria-disabled", "true")

    await user.click(fingerprintSwitch)

    expect(fingerprintMock.createFingerprintCredential).toHaveBeenCalledWith(
      USER
    )
    expect(fingerprintSwitch).toHaveAttribute("aria-disabled", "true")
    expect(fingerprintSwitch).toHaveAttribute("aria-busy", "true")
    expect(
      screen.getByText("Waiting for fingerprint enrollment…")
    ).toBeInTheDocument()

    await act(async () => {
      resolveEnrollment("cred-abc")
      await pending
    })

    await waitFor(() => {
      expect(useSettingsStore.getState()).toMatchObject({
        fingerprintEnabled: true,
        fingerprintCredentialId: "cred-abc",
      })
    })
    expect(screen.getByText("Fingerprint enrolled")).toBeInTheDocument()
    expect(fingerprintSwitch).toHaveAttribute("aria-checked", "true")
    expect(fingerprintSwitch).not.toHaveAttribute("aria-disabled", "true")
    expect(
      screen.queryByText("Waiting for fingerprint enrollment…")
    ).not.toBeInTheDocument()

    await user.click(fingerprintSwitch)

    expect(useSettingsStore.getState()).toMatchObject({
      fingerprintEnabled: false,
      fingerprintCredentialId: null,
    })
    expect(screen.queryByText("Fingerprint enrolled")).not.toBeInTheDocument()
    expect(fingerprintSwitch).toHaveAttribute("aria-checked", "false")
    expect(fingerprintMock.createFingerprintCredential).toHaveBeenCalledTimes(1)
  })

  it("reports enrollment failures and clears the error on retry", async () => {
    const user = userEvent.setup()
    fingerprintMock.createFingerprintCredential.mockRejectedValueOnce(
      new Error("Fingerprint cancelled")
    )
    render(<FingerprintSettings />)
    const fingerprintSwitch = screen.getByRole("switch", {
      name: "Fingerprint unlock",
    })

    await user.click(fingerprintSwitch)

    expect(
      await screen.findByText("Fingerprint enrollment failed")
    ).toBeInTheDocument()
    expect(screen.getByText("Fingerprint cancelled")).toBeInTheDocument()
    expect(useSettingsStore.getState()).toMatchObject({
      fingerprintEnabled: false,
      fingerprintCredentialId: null,
    })
    expect(fingerprintSwitch).toHaveAttribute("aria-checked", "false")
    expect(fingerprintSwitch).not.toHaveAttribute("aria-disabled", "true")

    fingerprintMock.createFingerprintCredential.mockRejectedValueOnce("raw")
    await user.click(fingerprintSwitch)
    expect(
      await screen.findByText(FINGERPRINT_ENROLL_ERROR_MESSAGE)
    ).toBeInTheDocument()

    let resolveRetry!: (credentialId: string) => void
    const retry = new Promise<string>((resolve) => {
      resolveRetry = resolve
    })
    fingerprintMock.createFingerprintCredential.mockReturnValueOnce(retry)
    await user.click(fingerprintSwitch)
    expect(
      screen.queryByText(FINGERPRINT_ENROLL_ERROR_MESSAGE)
    ).not.toBeInTheDocument()
    expect(
      screen.getByText("Waiting for fingerprint enrollment…")
    ).toBeInTheDocument()

    await act(async () => {
      resolveRetry("cred-retry")
      await retry
    })
    await waitFor(() => {
      expect(useSettingsStore.getState().fingerprintCredentialId).toBe(
        "cred-retry"
      )
    })
  })

  it("disables fingerprint setup when unsupported and checks while resolving", () => {
    supportMock.useFingerprintSupport.mockReturnValue("unsupported")
    const unsupported = render(<FingerprintSettings />)
    const unsupportedSwitch = screen.getByRole("switch", {
      name: "Fingerprint unlock",
    })
    expect(unsupportedSwitch).toHaveAttribute("aria-disabled", "true")
    expect(screen.getByRole("alert")).toHaveTextContent(
      FINGERPRINT_UNSUPPORTED_MESSAGE
    )
    expect(
      screen.queryByText("Checking fingerprint support…")
    ).not.toBeInTheDocument()
    unsupported.unmount()

    supportMock.useFingerprintSupport.mockReturnValue("checking")
    render(<FingerprintSettings />)
    expect(
      screen.getByRole("switch", { name: "Fingerprint unlock" })
    ).toHaveAttribute("aria-disabled", "true")
    expect(
      screen.getByText("Checking fingerprint support…")
    ).toBeInTheDocument()
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })

  it("ignores enrollment settlement after unmount", async () => {
    const user = userEvent.setup()
    supportMock.useFingerprintSupport.mockReturnValue("supported")

    let resolveEnrollment!: (credentialId: string) => void
    const pendingSuccess = new Promise<string>((resolve) => {
      resolveEnrollment = resolve
    })
    fingerprintMock.createFingerprintCredential.mockReturnValueOnce(
      pendingSuccess
    )
    const first = render(<FingerprintSettings />)
    await user.click(screen.getByRole("switch", { name: "Fingerprint unlock" }))
    first.unmount()
    await act(async () => {
      resolveEnrollment("cred-late")
      await pendingSuccess
    })
    expect(useSettingsStore.getState()).toMatchObject({
      fingerprintEnabled: false,
      fingerprintCredentialId: null,
    })

    let rejectEnrollment!: (error: Error) => void
    const pendingFailure = new Promise<string>((_, reject) => {
      rejectEnrollment = reject
    })
    fingerprintMock.createFingerprintCredential.mockReturnValueOnce(
      pendingFailure
    )
    const second = render(<FingerprintSettings />)
    await user.click(screen.getByRole("switch", { name: "Fingerprint unlock" }))
    second.unmount()
    await act(async () => {
      rejectEnrollment(new Error("late"))
      await pendingFailure.catch(() => undefined)
    })
    expect(useSettingsStore.getState()).toMatchObject({
      fingerprintEnabled: false,
      fingerprintCredentialId: null,
    })
  })

  it("locks the session from the account section", async () => {
    const user = userEvent.setup()
    useSessionStore.setState({
      screen: "desktop",
      sessionActionsOpen: true,
    })
    render(<AccountSessionSettings />)

    expect(screen.getByText(USER.name)).toBeInTheDocument()
    expect(screen.getByText(USER.role)).toBeInTheDocument()
    expect(screen.getByText(getDeviceName())).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Lock now" }))

    expect(useSessionStore.getState()).toMatchObject({
      screen: "lock",
      sessionActionsOpen: false,
    })
  })
})
