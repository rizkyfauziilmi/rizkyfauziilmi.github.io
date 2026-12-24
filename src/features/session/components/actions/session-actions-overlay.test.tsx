// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import {
  SessionActionsOverlay,
  toggleConfirmation,
} from "@/features/session/components/actions/session-actions-overlay"
import { MACHINE, USER } from "@/lib/session/profile"

function renderOverlay(
  open: boolean,
  handlers: Partial<{
    onOpenChange: (open: boolean) => void
    onLock: () => void
    onLogout: () => void
    onShutdown: () => void
  }> = {}
) {
  return render(
    <SessionActionsOverlay
      open={open}
      onOpenChange={handlers.onOpenChange ?? (() => {})}
      onLock={handlers.onLock ?? (() => {})}
      onLogout={handlers.onLogout ?? (() => {})}
      onShutdown={handlers.onShutdown ?? (() => {})}
    />
  )
}

describe("SessionActionsOverlay", () => {
  it("renders the session cards, account clock, and keyboard hints", () => {
    renderOverlay(true)

    const dialog = screen.getByRole("dialog", { name: "Session actions" })
    expect(dialog).toHaveAttribute("aria-modal", "true")
    expect(screen.getByRole("heading", { name: "Session" })).toBeInTheDocument()
    expect(
      screen.getByText(new RegExp(`${USER.username}@${MACHINE.hostname}`))
    ).toBeInTheDocument()
    expect(screen.getByText(/\d{1,2}:\d{2} (AM|PM)/)).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Lock" })).toBeInTheDocument()
    expect(screen.getByText("Secure session")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Logout" })).toBeInTheDocument()
    expect(screen.getByText("End current session")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Shutdown" })).toBeInTheDocument()
    expect(screen.getByText("Power off system")).toBeInTheDocument()
    expect(screen.getByText("[Esc]")).toBeInTheDocument()
    expect(screen.getByText("Cancel")).toBeInTheDocument()
    expect(screen.getByText("[L]")).toBeInTheDocument()
    expect(screen.getByText("[O]")).toBeInTheDocument()
    expect(screen.getByText("[S]")).toBeInTheDocument()
  })

  it("renders nothing when closed", () => {
    const { container } = renderOverlay(false)

    expect(container).toBeEmptyDOMElement()
  })

  it("requires a second click before logout or shutdown runs", async () => {
    const user = userEvent.setup()
    const onLogout = vi.fn()
    const onShutdown = vi.fn()
    renderOverlay(true, { onLogout, onShutdown })

    await user.click(screen.getByRole("button", { name: "Logout" }))
    expect(onLogout).not.toHaveBeenCalled()
    expect(
      screen.getByRole("button", { name: "Confirm logout" })
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Shutdown" }))
    expect(onShutdown).not.toHaveBeenCalled()
    expect(
      screen.getByRole("button", { name: "Confirm shutdown" })
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Confirm shutdown" }))
    expect(onShutdown).toHaveBeenCalledTimes(1)
    expect(onLogout).not.toHaveBeenCalled()
  })

  it("handles lock, confirmation, and cancel keyboard shortcuts", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    const onLock = vi.fn()
    const onLogout = vi.fn()
    renderOverlay(true, { onOpenChange, onLock, onLogout })

    await user.keyboard("l")
    expect(onLock).toHaveBeenCalledTimes(1)

    await user.keyboard("{Escape}")
    expect(onOpenChange).toHaveBeenCalledWith(false)

    await user.keyboard("o")
    expect(onLogout).not.toHaveBeenCalled()
    await user.keyboard("o")
    expect(onLogout).toHaveBeenCalledTimes(1)
  })

  it("toggles confirmation between logout and shutdown before running", () => {
    expect(toggleConfirmation(null, "logout")).toEqual({
      pending: "logout",
      confirmed: false,
    })
    expect(toggleConfirmation("logout", "logout")).toEqual({
      pending: null,
      confirmed: true,
    })
    expect(toggleConfirmation("logout", "shutdown")).toEqual({
      pending: "shutdown",
      confirmed: false,
    })
    expect(toggleConfirmation("shutdown", "logout")).toEqual({
      pending: "logout",
      confirmed: false,
    })
    expect(toggleConfirmation("shutdown", "shutdown")).toEqual({
      pending: null,
      confirmed: true,
    })
  })
})
