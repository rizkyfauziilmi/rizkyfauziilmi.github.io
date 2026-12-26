// @vitest-environment jsdom
import * as React from "react"
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { ChangePasswordDialog } from "@/features/settings/components/change-password-dialog"
import { PasswordSettings } from "@/features/settings/components/password-settings"
import {
  CURRENT_PASSWORD_REQUIRED_MESSAGE,
  NEW_PASSWORD_REQUIRED_MESSAGE,
  NEW_PASSWORD_TOO_SHORT_MESSAGE,
  hashPassword,
} from "@/lib/session/password"
import { useAuthStore } from "@/store/auth"

const RIZKY_HASH =
  "bd5da0062bd03ed3d2b9a87daa05d2a034fc564314280c2feb7ce5dcd91574c0"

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
  onChanged,
}: {
  onOpenChange?: (open: boolean) => void
  onChanged?: () => void
}) {
  const [open, setOpen] = React.useState(true)
  return (
    <ChangePasswordDialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange?.(next)
        setOpen(next)
      }}
      onChanged={() => onChanged?.()}
    />
  )
}

function seedAuth() {
  useAuthStore.setState({ passwordHash: RIZKY_HASH, onboarded: true })
}

function getOldInput() {
  return screen.getByLabelText("Old password") as HTMLInputElement
}

function getNewInput() {
  return screen.getByLabelText("New password") as HTMLInputElement
}

describe("ChangePasswordDialog", () => {
  beforeEach(() => {
    seedAuth()
  })

  it("validates old and new passwords with Zod before submitting", async () => {
    const user = userEvent.setup()
    render(<DialogHarness />)

    expect(getOldInput()).toHaveAttribute("type", "password")
    expect(getNewInput()).toHaveAttribute("type", "password")

    await user.click(screen.getByRole("button", { name: "Update password" }))
    expect(
      screen.getByText(CURRENT_PASSWORD_REQUIRED_MESSAGE)
    ).toBeInTheDocument()
    expect(screen.getByText(NEW_PASSWORD_REQUIRED_MESSAGE)).toBeInTheDocument()

    await user.type(getOldInput(), "rizky0806")
    expect(
      screen.queryByText(CURRENT_PASSWORD_REQUIRED_MESSAGE)
    ).not.toBeInTheDocument()

    await user.type(getNewInput(), "short")
    await user.click(screen.getByRole("button", { name: "Update password" }))
    expect(screen.getByText(NEW_PASSWORD_TOO_SHORT_MESSAGE)).toBeInTheDocument()
    expect(useAuthStore.getState().passwordHash).toBe(RIZKY_HASH)

    await user.click(screen.getByRole("button", { name: "Show old password" }))
    expect(getOldInput()).toHaveAttribute("type", "text")
    await user.click(screen.getByRole("button", { name: "Hide old password" }))
    expect(getOldInput()).toHaveAttribute("type", "password")

    await user.click(screen.getByRole("button", { name: "Show new password" }))
    expect(getNewInput()).toHaveAttribute("type", "text")
    await user.click(screen.getByRole("button", { name: "Hide new password" }))
    expect(getNewInput()).toHaveAttribute("type", "password")
  })

  it("shows an old-password error when the current password is wrong", async () => {
    const user = userEvent.setup()
    render(<DialogHarness />)

    await user.type(getOldInput(), "wrong-password")
    await user.type(getNewInput(), "new-password")
    await user.click(screen.getByRole("button", { name: "Update password" }))

    expect(await screen.findByText("Incorrect password")).toBeInTheDocument()
    expect(useAuthStore.getState().passwordHash).toBe(RIZKY_HASH)
    expect(getOldInput()).toHaveAttribute("aria-invalid", "true")

    await user.type(getOldInput(), "x")
    expect(screen.queryByText("Incorrect password")).not.toBeInTheDocument()
  })

  it("shows a general error when the store rejects unexpectedly", async () => {
    const user = userEvent.setup()
    useAuthStore.setState({
      changePassword: () => Promise.reject(new Error("storage busy")),
    })
    render(<DialogHarness />)

    await user.type(getOldInput(), "rizky0806")
    await user.type(getNewInput(), "new-password")
    await user.click(screen.getByRole("button", { name: "Update password" }))

    expect(await screen.findByText("storage busy")).toBeInTheDocument()
    expect(screen.getByText("Password not updated")).toBeInTheDocument()

    await user.type(getOldInput(), "!")
    expect(screen.queryByText("storage busy")).not.toBeInTheDocument()
  })

  it("falls back to a generic message for non-Error rejections", async () => {
    const user = userEvent.setup()
    useAuthStore.setState({
      changePassword: () => Promise.reject("boom"),
    })
    render(<DialogHarness />)

    await user.type(getOldInput(), "rizky0806")
    await user.type(getNewInput(), "new-password")
    await user.click(screen.getByRole("button", { name: "Update password" }))

    expect(
      await screen.findByText("Could not update the password. Try again.")
    ).toBeInTheDocument()
  })

  it("updates the password, closes, and calls onChanged", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    const onChanged = vi.fn()
    render(<DialogHarness onOpenChange={onOpenChange} onChanged={onChanged} />)

    await user.type(getOldInput(), "rizky0806")
    await user.type(getNewInput(), "new-password")
    await user.click(screen.getByRole("button", { name: "Update password" }))

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
    expect(onChanged).toHaveBeenCalledTimes(1)
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(useAuthStore.getState().passwordHash).toBe(
      await hashPassword("new-password")
    )
  })

  it("blocks duplicate submits and close attempts while updating", async () => {
    const user = userEvent.setup()
    const pending = deferred<void>()
    const changePassword = vi.fn(() => pending.promise)
    useAuthStore.setState({ changePassword })
    const onOpenChange = vi.fn()
    render(<DialogHarness onOpenChange={onOpenChange} />)

    await user.type(getOldInput(), "rizky0806")
    await user.type(getNewInput(), "new-password")
    await user.click(screen.getByRole("button", { name: "Update password" }))

    const updating = screen.getByRole("button", { name: "Updating…" })
    expect(updating).toBeDisabled()
    expect(getOldInput()).toBeDisabled()
    expect(getNewInput()).toBeDisabled()

    fireEvent.submit(getOldInput().closest("form")!)
    expect(changePassword).toHaveBeenCalledTimes(1)
    await user.keyboard("{Escape}")
    expect(onOpenChange).not.toHaveBeenCalledWith(false)

    await act(async () => {
      pending.resolve()
      await pending.promise
    })
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("resets fields on cancel", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    render(<DialogHarness onOpenChange={onOpenChange} />)

    await user.type(getOldInput(), "rizky0806")
    await user.click(screen.getByRole("button", { name: "Cancel" }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("ignores results that settle after unmount", async () => {
    const user = userEvent.setup()
    const pending = deferred<void>()
    useAuthStore.setState({
      changePassword: () => pending.promise,
    })
    const onChanged = vi.fn()
    const { unmount } = render(
      <ChangePasswordDialog
        open
        onOpenChange={() => undefined}
        onChanged={onChanged}
      />
    )
    await user.type(getOldInput(), "rizky0806")
    await user.type(getNewInput(), "new-password")
    await user.click(screen.getByRole("button", { name: "Update password" }))
    unmount()
    await act(async () => {
      pending.resolve()
      await pending.promise
    })
    expect(onChanged).not.toHaveBeenCalled()
  })

  it("ignores errors that settle after unmount", async () => {
    const user = userEvent.setup()
    const pending = deferred<void>()
    useAuthStore.setState({
      changePassword: () => pending.promise,
    })
    const { unmount } = render(
      <ChangePasswordDialog
        open
        onOpenChange={() => undefined}
        onChanged={() => undefined}
      />
    )
    await user.type(getOldInput(), "rizky0806")
    await user.type(getNewInput(), "new-password")
    await user.click(screen.getByRole("button", { name: "Update password" }))
    unmount()
    await act(async () => {
      pending.reject(new Error("late"))
      await pending.promise.catch(() => undefined)
    })
  })
})

describe("PasswordSettings", () => {
  it("opens the dialog, shows a status after updating, and clears it on reopen", async () => {
    const user = userEvent.setup()
    seedAuth()
    render(<PasswordSettings />)

    expect(
      screen.getByRole("heading", { name: "Password" })
    ).toBeInTheDocument()
    expect(screen.queryByText("Password updated")).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Change password" }))
    await user.type(getOldInput(), "rizky0806")
    await user.type(getNewInput(), "new-password")
    await user.click(screen.getByRole("button", { name: "Update password" }))

    expect(await screen.findByText("Password updated")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Change password" }))
    expect(screen.queryByText("Password updated")).not.toBeInTheDocument()
    expect(getOldInput()).toHaveValue("")
    expect(getNewInput()).toHaveValue("")
  })
})
