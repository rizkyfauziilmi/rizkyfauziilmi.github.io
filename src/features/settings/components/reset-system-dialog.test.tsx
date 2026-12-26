// @vitest-environment jsdom
import * as React from "react"
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { ResetSystemDialog } from "@/features/settings/components/reset-system-dialog"
import { SITE_RESET_ERROR_MESSAGE } from "@/features/settings/hooks/use-site-reset"
import type { AuthCredentials, AuthProof } from "@/lib/session/auth"
import { FINGERPRINT_VERIFY_ERROR_MESSAGE } from "@/lib/session/fingerprint"
import { useAuthStore } from "@/store/auth"
import { resumePersistence } from "@/store/storage"
import { useSettingsStore } from "@/store/settings"

const TEST_PASSWORD_HASH =
  "bd5da0062bd03ed3d2b9a87daa05d2a034fc564314280c2feb7ce5dcd91574c0"

type FingerprintSupport = "checking" | "supported" | "unsupported"

const authMock = vi.hoisted(() => ({
  verifyAuthProof:
    vi.fn<(proof: AuthProof, credentials: AuthCredentials) => Promise<void>>(),
  original: null as
    ((proof: AuthProof, credentials: AuthCredentials) => Promise<void>) | null,
}))

vi.mock("@/lib/session/auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/session/auth")>()
  authMock.original = actual.verifyAuthProof
  return {
    ...actual,
    verifyAuthProof: authMock.verifyAuthProof,
  }
})

const fingerprintMock = vi.hoisted(() => ({
  verifyFingerprintCredential: vi.fn<(credentialId: string) => Promise<void>>(),
}))

vi.mock("@/lib/session/fingerprint", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/lib/session/fingerprint")>()
  return {
    ...actual,
    verifyFingerprintCredential: fingerprintMock.verifyFingerprintCredential,
  }
})

const supportMock = vi.hoisted(() => ({
  useFingerprintSupport: vi.fn<() => FingerprintSupport>(),
}))

vi.mock("@/hooks/use-fingerprint-support", () => supportMock)

const siteDataMock = vi.hoisted(() => ({
  clearSiteData: vi.fn<() => Promise<void>>(),
  reloadPage: vi.fn<() => void>(),
}))

vi.mock("@/lib/system/site-data", () => siteDataMock)

const opfsMock = vi.hoisted(() => ({
  waitForPendingWallpaperOperations: vi.fn<() => Promise<void>>(),
  suspendWallpaperOperations: vi.fn<() => void>(),
  resumeWallpaperOperations: vi.fn<() => void>(),
}))

vi.mock("@/lib/wallpapers/opfs", () => opfsMock)

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

function DialogHarness({
  onOpenChange,
}: {
  onOpenChange?: (open: boolean) => void
}) {
  const [open, setOpen] = React.useState(true)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Reopen reset
      </button>
      <ResetSystemDialog
        open={open}
        onOpenChange={(next) => {
          onOpenChange?.(next)
          setOpen(next)
        }}
      />
    </>
  )
}

function enableFingerprint(credentialId = "cred-1") {
  useSettingsStore.setState({
    fingerprintEnabled: true,
    fingerprintCredentialId: credentialId,
  })
}

function getPasswordInput() {
  return screen.getByLabelText("Password") as HTMLInputElement
}

describe("ResetSystemDialog", () => {
  beforeEach(() => {
    resumePersistence()
    useAuthStore.setState({
      passwordHash: TEST_PASSWORD_HASH,
      onboarded: true,
    })
    window.localStorage.clear()
    window.sessionStorage.clear()
    supportMock.useFingerprintSupport.mockReset().mockReturnValue("supported")
    authMock.verifyAuthProof
      .mockReset()
      .mockImplementation((proof, credentials) =>
        authMock.original!(proof, credentials)
      )
    fingerprintMock.verifyFingerprintCredential
      .mockReset()
      .mockResolvedValue(undefined)
    siteDataMock.clearSiteData.mockReset().mockResolvedValue(undefined)
    siteDataMock.reloadPage.mockReset()
    opfsMock.waitForPendingWallpaperOperations
      .mockReset()
      .mockResolvedValue(undefined)
    opfsMock.suspendWallpaperOperations.mockReset()
    opfsMock.resumeWallpaperOperations.mockReset()
  })

  afterEach(() => {
    resumePersistence()
  })

  it("shows fingerprint reset only when enrolled, enabled, and supported", () => {
    const cases: Array<{
      enabled: boolean
      credentialId: string | null
      support: FingerprintSupport
    }> = [
      { enabled: false, credentialId: "cred-1", support: "supported" },
      { enabled: true, credentialId: null, support: "supported" },
      { enabled: true, credentialId: "cred-1", support: "unsupported" },
      { enabled: true, credentialId: "cred-1", support: "checking" },
    ]

    for (const variant of cases) {
      supportMock.useFingerprintSupport.mockReturnValue(variant.support)
      useSettingsStore.setState({
        fingerprintEnabled: variant.enabled,
        fingerprintCredentialId: variant.credentialId,
      })
      const { unmount } = render(
        <ResetSystemDialog open onOpenChange={() => undefined} />
      )
      expect(
        screen.queryByRole("button", { name: "Reset with fingerprint" })
      ).not.toBeInTheDocument()
      unmount()
    }

    supportMock.useFingerprintSupport.mockReturnValue("supported")
    useSettingsStore.setState({
      fingerprintEnabled: true,
      fingerprintCredentialId: "cred-1",
    })
    render(<ResetSystemDialog open onOpenChange={() => undefined} />)
    expect(
      screen.getByRole("button", { name: "Reset with fingerprint" })
    ).toBeEnabled()
  })

  it("rejects an empty submit and validates the password with error clearing", async () => {
    const user = userEvent.setup()
    render(<DialogHarness />)
    const input = getPasswordInput()
    const form = input.closest("form")
    expect(form).not.toBeNull()

    expect(input).toHaveAttribute("type", "password")
    fireEvent.submit(form!)
    expect(authMock.verifyAuthProof).not.toHaveBeenCalled()

    await user.click(screen.getByRole("button", { name: "Show password" }))
    expect(input).toHaveAttribute("type", "text")
    await user.click(screen.getByRole("button", { name: "Hide password" }))
    expect(input).toHaveAttribute("type", "password")

    await user.type(input, "wrong-password")
    await user.click(screen.getByRole("button", { name: "Reset everything" }))
    expect(await screen.findByText("Incorrect password")).toBeInTheDocument()
    expect(input).toHaveAttribute("aria-invalid", "true")
    expect(input).toHaveAttribute("aria-describedby", "reset-password-error")
    expect(siteDataMock.clearSiteData).not.toHaveBeenCalled()
    expect(siteDataMock.reloadPage).not.toHaveBeenCalled()

    await user.type(input, "!")
    expect(screen.queryByText("Incorrect password")).not.toBeInTheDocument()
    expect(input).not.toHaveAttribute("aria-invalid")
    expect(input).not.toHaveAttribute("aria-describedby")
  })

  it("shows verifying and resetting states, blocking close and duplicate submits", async () => {
    const user = userEvent.setup()
    const pendingPassword = deferred<void>()
    authMock.verifyAuthProof.mockReturnValueOnce(pendingPassword.promise)
    const pendingClear = deferred<void>()
    siteDataMock.clearSiteData.mockReturnValueOnce(pendingClear.promise)
    const onOpenChange = vi.fn()
    render(<DialogHarness onOpenChange={onOpenChange} />)
    const input = getPasswordInput()
    const form = input.closest("form")!
    await user.type(input, "rizky0806")
    await user.click(screen.getByRole("button", { name: "Reset everything" }))

    const verifying = screen.getByRole("button", { name: "Verifying…" })
    expect(verifying).toBeDisabled()
    expect(input).toBeDisabled()
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled()

    fireEvent.submit(form)
    expect(authMock.verifyAuthProof).toHaveBeenCalledTimes(1)
    await user.keyboard("{Escape}")
    expect(screen.getByText("Reset all data?")).toBeInTheDocument()
    expect(onOpenChange).not.toHaveBeenCalled()

    await act(async () => {
      pendingPassword.resolve()
    })
    await waitFor(() =>
      expect(siteDataMock.clearSiteData).toHaveBeenCalledTimes(1)
    )
    const resetting = screen.getByRole("button", { name: "Resetting…" })
    expect(resetting).toBeDisabled()
    expect(resetting).toHaveAttribute("aria-busy", "true")
    expect(opfsMock.suspendWallpaperOperations).toHaveBeenCalledTimes(1)
    expect(opfsMock.waitForPendingWallpaperOperations).toHaveBeenCalledTimes(1)

    fireEvent.submit(form)
    expect(siteDataMock.clearSiteData).toHaveBeenCalledTimes(1)

    await act(async () => {
      pendingClear.resolve()
    })
    await waitFor(() =>
      expect(siteDataMock.reloadPage).toHaveBeenCalledTimes(1)
    )
    expect(screen.getByRole("button", { name: "Resetting…" })).toBeDisabled()
  })

  it("reports reset failure, restores controls, and allows retry", async () => {
    const user = userEvent.setup()
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined)
    siteDataMock.clearSiteData
      .mockRejectedValueOnce(new Error("busy"))
      .mockResolvedValueOnce(undefined)
    render(<DialogHarness />)
    const input = getPasswordInput()
    await user.type(input, "rizky0806")
    await user.click(screen.getByRole("button", { name: "Reset everything" }))

    expect(await screen.findByText("Reset failed")).toBeInTheDocument()
    expect(screen.getByText(SITE_RESET_ERROR_MESSAGE)).toBeInTheDocument()
    expect(siteDataMock.reloadPage).not.toHaveBeenCalled()
    expect(opfsMock.resumeWallpaperOperations).toHaveBeenCalledTimes(1)
    expect(input).toBeEnabled()
    expect(
      screen.getByRole("button", { name: "Reset everything" })
    ).toBeEnabled()
    expect(screen.getByRole("button", { name: "Cancel" })).toBeEnabled()
    expect(consoleError).toHaveBeenCalled()

    await user.type(input, "!")
    expect(screen.queryByText("Reset failed")).not.toBeInTheDocument()

    await user.clear(input)
    await user.type(input, "rizky0806")
    await user.click(screen.getByRole("button", { name: "Reset everything" }))
    await waitFor(() =>
      expect(siteDataMock.reloadPage).toHaveBeenCalledTimes(1)
    )
    expect(siteDataMock.clearSiteData).toHaveBeenCalledTimes(2)
    consoleError.mockRestore()
  })

  it("verifies fingerprint and enters resetting state", async () => {
    const user = userEvent.setup()
    enableFingerprint()
    const pendingVerify = deferred<void>()
    fingerprintMock.verifyFingerprintCredential.mockReturnValueOnce(
      pendingVerify.promise
    )
    const pendingClear = deferred<void>()
    siteDataMock.clearSiteData.mockReturnValueOnce(pendingClear.promise)
    render(<DialogHarness />)

    await user.click(
      screen.getByRole("button", { name: "Reset with fingerprint" })
    )
    expect(fingerprintMock.verifyFingerprintCredential).toHaveBeenCalledWith(
      "cred-1"
    )
    const verifying = screen.getByRole("button", {
      name: "Verifying fingerprint…",
    })
    expect(verifying).toBeDisabled()
    expect(verifying).toHaveAttribute("aria-busy", "true")
    expect(getPasswordInput()).toBeDisabled()

    await act(async () => {
      pendingVerify.resolve()
    })
    await waitFor(() =>
      expect(siteDataMock.clearSiteData).toHaveBeenCalledTimes(1)
    )
    expect(screen.getByRole("button", { name: "Resetting…" })).toBeDisabled()

    await act(async () => {
      pendingClear.resolve()
    })
    await waitFor(() =>
      expect(siteDataMock.reloadPage).toHaveBeenCalledTimes(1)
    )
  })

  it("shows fingerprint errors, clears them on input, and resets after success", async () => {
    const user = userEvent.setup()
    enableFingerprint()
    fingerprintMock.verifyFingerprintCredential
      .mockRejectedValueOnce(new Error("Fingerprint cancelled"))
      .mockRejectedValueOnce("raw failure")
      .mockRejectedValueOnce(new Error(""))
      .mockResolvedValueOnce(undefined)
    render(<DialogHarness />)
    const fpButton = () =>
      screen.getByRole("button", { name: "Reset with fingerprint" })

    await user.click(fpButton())
    expect(await screen.findByText("Fingerprint cancelled")).toBeInTheDocument()
    expect(siteDataMock.clearSiteData).not.toHaveBeenCalled()

    await user.click(fpButton())
    expect(
      await screen.findByText(FINGERPRINT_VERIFY_ERROR_MESSAGE)
    ).toBeInTheDocument()

    await user.click(fpButton())
    expect(
      await screen.findByText(FINGERPRINT_VERIFY_ERROR_MESSAGE)
    ).toBeInTheDocument()
    expect(fpButton()).toBeEnabled()

    await user.type(getPasswordInput(), "a")
    expect(
      screen.queryByText(FINGERPRINT_VERIFY_ERROR_MESSAGE)
    ).not.toBeInTheDocument()

    await user.click(fpButton())
    await waitFor(() =>
      expect(siteDataMock.reloadPage).toHaveBeenCalledTimes(1)
    )
    expect(siteDataMock.clearSiteData).toHaveBeenCalledTimes(1)
  })

  it("clears password and verification state when closed and reopened", async () => {
    const user = userEvent.setup()
    enableFingerprint()
    fingerprintMock.verifyFingerprintCredential.mockRejectedValueOnce(
      new Error("Fingerprint cancelled")
    )
    render(<DialogHarness />)
    await user.type(getPasswordInput(), "secret")
    await user.click(screen.getByRole("button", { name: "Show password" }))
    await user.click(
      screen.getByRole("button", { name: "Reset with fingerprint" })
    )
    expect(await screen.findByText("Fingerprint cancelled")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Cancel" }))
    await waitFor(() =>
      expect(screen.queryByText("Reset all data?")).not.toBeInTheDocument()
    )
    await user.click(screen.getByRole("button", { name: "Reopen reset" }))
    expect(await screen.findByText("Reset all data?")).toBeInTheDocument()
    const input = getPasswordInput()
    expect(input).toHaveValue("")
    expect(input).toHaveAttribute("type", "password")
    expect(screen.queryByText("Fingerprint cancelled")).not.toBeInTheDocument()
  })

  it("ignores password verification results after unmount", async () => {
    const user = userEvent.setup()
    const pending = deferred<void>()
    authMock.verifyAuthProof.mockReturnValueOnce(pending.promise)
    const { unmount } = render(<DialogHarness />)
    const input = getPasswordInput()
    await user.type(input, "rizky0806")
    fireEvent.submit(input.closest("form")!)
    await waitFor(() =>
      expect(authMock.verifyAuthProof).toHaveBeenCalledTimes(1)
    )

    unmount()
    await act(async () => {
      pending.resolve()
    })
    expect(siteDataMock.clearSiteData).not.toHaveBeenCalled()
    expect(siteDataMock.reloadPage).not.toHaveBeenCalled()
  })

  it("ignores fingerprint verification results after unmount", async () => {
    const user = userEvent.setup()
    enableFingerprint()
    const pendingResolve = deferred<void>()
    const pendingReject = deferred<void>()
    fingerprintMock.verifyFingerprintCredential
      .mockReturnValueOnce(pendingResolve.promise)
      .mockReturnValueOnce(pendingReject.promise)

    const first = render(<DialogHarness />)
    await user.click(
      screen.getByRole("button", { name: "Reset with fingerprint" })
    )
    await waitFor(() =>
      expect(fingerprintMock.verifyFingerprintCredential).toHaveBeenCalledTimes(
        1
      )
    )
    first.unmount()
    await act(async () => {
      pendingResolve.resolve()
    })
    expect(siteDataMock.clearSiteData).not.toHaveBeenCalled()

    const second = render(<DialogHarness />)
    await user.click(
      screen.getByRole("button", { name: "Reset with fingerprint" })
    )
    expect(fingerprintMock.verifyFingerprintCredential).toHaveBeenCalledTimes(2)
    second.unmount()
    await act(async () => {
      pendingReject.reject(new Error("late rejection"))
      await Promise.resolve()
    })
    expect(siteDataMock.clearSiteData).not.toHaveBeenCalled()
  })

  it("falls back to the incorrect-password message for non-Error rejections", async () => {
    const user = userEvent.setup()
    authMock.verifyAuthProof.mockRejectedValueOnce("raw failure")
    render(<DialogHarness />)

    await user.type(getPasswordInput(), "rizky0806")
    await user.click(screen.getByRole("button", { name: "Reset everything" }))

    expect(await screen.findByText("Incorrect password")).toBeInTheDocument()
    expect(siteDataMock.clearSiteData).not.toHaveBeenCalled()
  })

  it("ignores password verification failures after unmount", async () => {
    const user = userEvent.setup()
    const pending = deferred<void>()
    authMock.verifyAuthProof.mockReturnValueOnce(pending.promise)
    const { unmount } = render(<DialogHarness />)
    const input = getPasswordInput()
    await user.type(input, "rizky0806")
    fireEvent.submit(input.closest("form")!)
    await waitFor(() =>
      expect(authMock.verifyAuthProof).toHaveBeenCalledTimes(1)
    )

    unmount()
    await act(async () => {
      pending.reject(new Error("late failure"))
      await pending.promise.catch(() => undefined)
    })
    expect(siteDataMock.clearSiteData).not.toHaveBeenCalled()
  })

  it("ignores reset completion after unmount", async () => {
    const user = userEvent.setup()
    const pendingClear = deferred<void>()
    siteDataMock.clearSiteData.mockReturnValueOnce(pendingClear.promise)
    const { unmount } = render(<DialogHarness />)
    await user.type(getPasswordInput(), "rizky0806")
    await user.click(screen.getByRole("button", { name: "Reset everything" }))
    await waitFor(() =>
      expect(siteDataMock.clearSiteData).toHaveBeenCalledTimes(1)
    )

    unmount()
    await act(async () => {
      pendingClear.resolve()
    })
    expect(siteDataMock.reloadPage).toHaveBeenCalledTimes(1)
  })
})
