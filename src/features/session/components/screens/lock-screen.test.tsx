// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { LockScreen } from "@/features/session/components/screens/lock-screen"
import { getInitials } from "@/lib/common/initials"
import { USER } from "@/lib/session/profile"
import { useAuthStore } from "@/store/auth"
import { useSessionStore } from "@/store/session"
import { useSettingsStore } from "@/store/settings"

const TEST_PASSWORD_HASH =
  "bd5da0062bd03ed3d2b9a87daa05d2a034fc564314280c2feb7ce5dcd91574c0"

const fingerprintMock = vi.hoisted(() => ({
  isFingerprintUnlockSupported: vi.fn<() => Promise<boolean>>(),
  verifyFingerprintCredential: vi.fn<(credentialId: string) => Promise<void>>(),
  FINGERPRINT_VERIFY_ERROR_MESSAGE:
    "Fingerprint verification failed. Try again or use your password.",
}))

vi.mock("@/lib/session/fingerprint", () => fingerprintMock)

async function flushSupportCheck() {
  await waitFor(() => {
    expect(fingerprintMock.isFingerprintUnlockSupported).toHaveBeenCalled()
  })
  await act(async () => {})
}

describe("LockScreen", () => {
  beforeEach(() => {
    useAuthStore.setState({
      passwordHash: TEST_PASSWORD_HASH,
      onboarded: true,
    })
    fingerprintMock.isFingerprintUnlockSupported
      .mockReset()
      .mockResolvedValue(true)
    fingerprintMock.verifyFingerprintCredential
      .mockReset()
      .mockResolvedValue(undefined)
  })

  it("renders the lock screen with the user avatar, name, and password input", async () => {
    const { container } = render(<LockScreen user={USER} />)
    const dialog = screen.getByRole("dialog", { name: "Lock screen" })

    expect(dialog).toHaveAttribute("aria-modal", "true")
    expect(dialog).not.toHaveClass("opacity-0")
    expect(screen.getByText(USER.name)).toBeInTheDocument()
    expect(screen.getByText(USER.role)).toBeInTheDocument()
    expect(container.querySelector('[data-slot="avatar"]')).not.toBeNull()
    expect(screen.getByText(getInitials(USER.name))).toBeInTheDocument()
    expect(container.querySelector('[data-slot="input-group"]')).not.toBeNull()
    expect(container.querySelector('[data-variant="glass"]')).not.toBeNull()
    expect(
      container.querySelector('[data-slot="input-group-control"]')
    ).not.toBeNull()
    expect(
      container.querySelector('[data-slot="input-group-addon"]')
    ).not.toBeNull()
    expect(container.querySelector('[data-slot="button"]')).not.toBeNull()

    const input = screen.getByPlaceholderText("Password")
    expect(input).toHaveAttribute("type", "password")
    expect(screen.getByLabelText("Password")).toBe(input)
    expect(
      screen.getByRole("button", { name: "Show password" })
    ).toBeInTheDocument()

    await flushSupportCheck()
    const startSpacer = container.querySelector(
      '[data-slot="input-group-addon"][aria-hidden="true"]'
    )
    expect(startSpacer).toHaveClass("w-[2.75rem]")
    expect(startSpacer).not.toHaveClass("w-[4.75rem]")
    expect(
      screen.queryByRole("button", { name: "Unlock with fingerprint" })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByText("Use fingerprint or enter your password")
    ).not.toBeInTheDocument()
    expect(screen.queryByText(/Hint:/)).not.toBeInTheDocument()
    expect(screen.queryByText("Incorrect password")).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Unlock" })
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Choose user" })
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Shut down" })
    ).toBeInTheDocument()
    expect(screen.queryByText("Choose a user")).not.toBeInTheDocument()
  })

  it("toggles password visibility and chooses a user", async () => {
    const user = userEvent.setup()
    render(<LockScreen user={USER} />)

    const input = screen.getByLabelText("Password")
    expect(input).toHaveAttribute("type", "password")

    await user.click(screen.getByRole("button", { name: "Show password" }))
    expect(input).toHaveAttribute("type", "text")
    expect(
      screen.getByRole("button", { name: "Hide password" })
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Choose user" }))
    expect(useSessionStore.getState().screen).toBe("logout")
  })

  it("rejects a wrong password and unlocks with the valid password", async () => {
    const user = userEvent.setup()
    render(<LockScreen user={USER} />)

    const input = screen.getByLabelText("Password")
    await user.type(input, "wrong-password{Enter}")

    expect(await screen.findByText("Incorrect password")).toBeInTheDocument()
    expect(useSessionStore.getState().screen).toBe("lock")

    await user.clear(input)
    await user.type(input, "rizky0806{Enter}")

    await waitFor(() => {
      expect(useSessionStore.getState().screen).toBe("desktop")
    })
  })

  it("shows fingerprint unlock only when enrolled, enabled, and supported", async () => {
    const user = userEvent.setup()
    useSettingsStore.setState({
      fingerprintEnabled: true,
      fingerprintCredentialId: "cred-1",
    })
    const { container } = render(<LockScreen user={USER} />)

    const fingerprint = await screen.findByRole("button", {
      name: "Unlock with fingerprint",
    })
    const startSpacer = container.querySelector(
      '[data-slot="input-group-addon"][aria-hidden="true"]'
    )
    expect(startSpacer).toHaveClass("w-[4.75rem]")
    expect(startSpacer).not.toHaveClass("w-[2.75rem]")
    expect(fingerprint).toBeEnabled()
    expect(
      screen.getByText("Use fingerprint or enter your password")
    ).toBeInTheDocument()

    await user.click(fingerprint)

    expect(fingerprintMock.verifyFingerprintCredential).toHaveBeenCalledWith(
      "cred-1"
    )
    await waitFor(() => {
      expect(useSessionStore.getState().screen).toBe("desktop")
    })
  })

  it("hides fingerprint when support is unavailable or enrollment is incomplete", async () => {
    fingerprintMock.isFingerprintUnlockSupported.mockResolvedValue(false)
    useSettingsStore.setState({
      fingerprintEnabled: true,
      fingerprintCredentialId: "cred-1",
    })
    const first = render(<LockScreen user={USER} />)
    await flushSupportCheck()
    expect(
      screen.queryByRole("button", { name: "Unlock with fingerprint" })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByText("Use fingerprint or enter your password")
    ).not.toBeInTheDocument()
    first.unmount()

    fingerprintMock.isFingerprintUnlockSupported.mockResolvedValue(true)
    useSettingsStore.setState({
      fingerprintEnabled: true,
      fingerprintCredentialId: null,
    })
    const second = render(<LockScreen user={USER} />)
    await flushSupportCheck()
    expect(
      screen.queryByRole("button", { name: "Unlock with fingerprint" })
    ).not.toBeInTheDocument()
    second.unmount()

    useSettingsStore.setState({
      fingerprintEnabled: false,
      fingerprintCredentialId: "cred-1",
    })
    render(<LockScreen user={USER} />)
    await flushSupportCheck()
    expect(
      screen.queryByRole("button", { name: "Unlock with fingerprint" })
    ).not.toBeInTheDocument()
  })

  it("shows fingerprint verification errors separately and keeps password fallback", async () => {
    const user = userEvent.setup()
    useSettingsStore.setState({
      fingerprintEnabled: true,
      fingerprintCredentialId: "cred-1",
    })
    fingerprintMock.verifyFingerprintCredential.mockRejectedValueOnce("boom")
    render(<LockScreen user={USER} />)

    const fingerprint = await screen.findByRole("button", {
      name: "Unlock with fingerprint",
    })
    await user.click(fingerprint)

    expect(
      await screen.findByText(fingerprintMock.FINGERPRINT_VERIFY_ERROR_MESSAGE)
    ).toBeInTheDocument()
    expect(screen.queryByText("Incorrect password")).not.toBeInTheDocument()
    expect(useSessionStore.getState().screen).toBe("lock")

    fingerprintMock.verifyFingerprintCredential.mockRejectedValueOnce(
      new Error("Custom verification failure")
    )
    await user.click(fingerprint)
    expect(
      await screen.findByText("Custom verification failure")
    ).toBeInTheDocument()

    await user.type(screen.getByLabelText("Password"), "wrong{Enter}")
    expect(await screen.findByText("Incorrect password")).toBeInTheDocument()
    expect(
      screen.queryByText("Custom verification failure")
    ).not.toBeInTheDocument()
  })

  it("ignores duplicate fingerprint requests while verification is pending", async () => {
    const user = userEvent.setup()
    let resolve!: () => void
    const pending = new Promise<void>((next) => {
      resolve = next
    })
    fingerprintMock.verifyFingerprintCredential.mockReturnValue(pending)
    useSettingsStore.setState({
      fingerprintEnabled: true,
      fingerprintCredentialId: "cred-1",
    })
    render(<LockScreen user={USER} />)

    const fingerprint = await screen.findByRole("button", {
      name: "Unlock with fingerprint",
    })
    await user.click(fingerprint)
    expect(fingerprint).toBeDisabled()
    await user.click(fingerprint)
    expect(fingerprintMock.verifyFingerprintCredential).toHaveBeenCalledTimes(1)

    await act(async () => {
      resolve()
      await pending
    })
    await waitFor(() => {
      expect(useSessionStore.getState().screen).toBe("desktop")
    })
  })

  it("ignores fingerprint results that settle after unmount", async () => {
    const user = userEvent.setup()
    let reject!: (error: Error) => void
    const firstPending = new Promise<void>((_, fail) => {
      reject = fail
    })
    fingerprintMock.verifyFingerprintCredential.mockReturnValue(firstPending)
    useSettingsStore.setState({
      fingerprintEnabled: true,
      fingerprintCredentialId: "cred-1",
    })
    const first = render(<LockScreen user={USER} />)

    let resolveSecond!: () => void
    const secondPending = new Promise<void>((next) => {
      resolveSecond = next
    })
    const firstButton = await screen.findByRole("button", {
      name: "Unlock with fingerprint",
    })
    await user.click(firstButton)
    first.unmount()
    await act(async () => {
      reject(new Error("late"))
      await firstPending.catch(() => undefined)
    })

    fingerprintMock.verifyFingerprintCredential.mockReturnValue(secondPending)
    const second = render(<LockScreen user={USER} />)
    const secondButton = await screen.findByRole("button", {
      name: "Unlock with fingerprint",
    })
    await user.click(secondButton)
    second.unmount()
    await act(async () => {
      resolveSecond()
      await secondPending
    })
    expect(useSessionStore.getState().screen).toBe("lock")
  })

  it("clears an error when the password changes after a failed attempt", async () => {
    const user = userEvent.setup()
    render(<LockScreen user={USER} />)

    await user.type(screen.getByLabelText("Password"), "wrong{Enter}")
    expect(await screen.findByText("Incorrect password")).toBeInTheDocument()

    await user.type(screen.getByLabelText("Password"), "x")
    expect(screen.queryByText("Incorrect password")).not.toBeInTheDocument()
  })

  it("submits the password form and unlocks the desktop", async () => {
    const user = userEvent.setup()
    render(<LockScreen user={USER} />)

    const input = screen.getByLabelText("Password")
    await user.type(input, "rizky0806")
    fireEvent.submit(input.closest("form")!)

    await waitFor(() => {
      expect(useSessionStore.getState().screen).toBe("desktop")
    })
  })

  it("aborts a pending password unlock when unmounted", async () => {
    const user = userEvent.setup()
    let resolve!: () => void
    const pending = new Promise<void>((next) => {
      resolve = next
    })
    const verifyProof = vi.fn(() => pending)
    const spy = vi
      .spyOn(useAuthStore.getState(), "verifyProof")
      .mockImplementation(verifyProof)
    const { unmount } = render(<LockScreen user={USER} />)

    await user.type(screen.getByLabelText("Password"), "rizky0806{Enter}")
    await waitFor(() => expect(verifyProof).toHaveBeenCalledTimes(1))
    unmount()
    await act(async () => {
      resolve()
      await pending
    })

    expect(useSessionStore.getState().screen).toBe("lock")
    spy.mockRestore()
  })
})
