// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import { LockScreen } from "@/features/session/components/screens/lock-screen"
import { getInitials } from "@/lib/common/initials"
import { USER } from "@/lib/session/profile"
import { useSessionStore } from "@/store/session"

describe("LockScreen", () => {
  it("renders the lock screen with the user avatar, name, and password input", () => {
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

    const fingerprint = screen.getByRole("button", {
      name: "Fingerprint not active yet",
    })
    expect(fingerprint).toBeDisabled()
    expect(
      screen.getByText("Fingerprint not active yet — press Enter to unlock")
    ).toBeInTheDocument()
    expect(
      screen.getByText(`Hint: ${USER.lockScreen.hint}`)
    ).toBeInTheDocument()
    expect(screen.queryByText("Incorrect password")).not.toBeInTheDocument()
    expect(
      screen.queryByText("Touch sensor or press Enter")
    ).not.toBeInTheDocument()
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
})
