// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import {
  SessionActionsOverlay,
  toggleConfirmation,
} from "@/features/session/components/actions/session-actions-overlay"
import { MACHINE, USER } from "@/lib/session/profile"
import { useClockStore } from "@/store/clock"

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
    expect(
      screen.getByText(new RegExp(`${USER.username}@${MACHINE.hostname}`))
    ).toHaveTextContent(/\d{2}:\d{2}/)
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

  it("ignores repeated, modified, and editable keyboard events", async () => {
    const onLock = vi.fn()
    const onOpenChange = vi.fn()
    renderOverlay(true, { onLock, onOpenChange })

    fireEvent.keyDown(window, { key: "l", repeat: true })
    fireEvent.keyDown(window, { key: "l", metaKey: true })
    fireEvent.keyDown(window, { key: "l", ctrlKey: true })
    fireEvent.keyDown(window, { key: "l", altKey: true })
    fireEvent.keyDown(window, { key: "x" })
    expect(onLock).not.toHaveBeenCalled()

    const input = document.createElement("input")
    document.body.appendChild(input)
    fireEvent.keyDown(input, { key: "l" })
    fireEvent.keyDown(input, { key: "Escape" })
    expect(onLock).not.toHaveBeenCalled()
    expect(onOpenChange).not.toHaveBeenCalled()
    input.remove()
  })

  it("renders chosen 12-hour format and manual clock changes immediately", () => {
    vi.useFakeTimers()
    try {
      vi.setSystemTime(new Date("2026-01-01T09:00:00"))
      renderOverlay(true)
      const badge = screen.getByText(
        new RegExp(`${USER.username}@${MACHINE.hostname}`)
      )
      expect(badge).toHaveTextContent("09:00")

      act(() => {
        useClockStore.getState().setTimeFormat("12h")
      })
      expect(badge).toHaveTextContent("9:00 AM")

      act(() => {
        useClockStore.getState().setShowSeconds(true)
      })
      expect(badge).toHaveTextContent("9:00:00 AM")

      act(() => {
        useClockStore.getState().setManualTime(new Date(2026, 0, 1, 21, 30, 0))
      })
      expect(badge).toHaveTextContent("9:30:00 PM")
    } finally {
      vi.useRealTimers()
    }
  })

  it("confirms shutdown with the s shortcut and ticks the clock", () => {
    vi.useFakeTimers()
    try {
      vi.setSystemTime(new Date("2026-01-01T09:00:00"))
      const onShutdown = vi.fn()
      renderOverlay(true, { onShutdown })
      expect(
        screen.getByText(new RegExp(`${USER.username}@${MACHINE.hostname}`))
      ).toHaveTextContent("09:00")

      fireEvent.keyDown(window, { key: "S" })
      expect(onShutdown).not.toHaveBeenCalled()
      fireEvent.keyDown(window, { key: "s" })
      expect(onShutdown).toHaveBeenCalledTimes(1)

      fireEvent.keyDown(window, { key: "Escape" })
      fireEvent.keyDown(window, { key: "s" })
      fireEvent.keyDown(window, { key: "s" })
      expect(onShutdown).toHaveBeenCalledTimes(2)

      act(() => {
        vi.advanceTimersByTime(1000)
        vi.setSystemTime(new Date("2026-01-01T09:01:00"))
        vi.advanceTimersByTime(1000)
      })
      expect(
        screen.getByText(new RegExp(`${USER.username}@${MACHINE.hostname}`))
      ).toHaveTextContent(/09:0[01]/)
    } finally {
      vi.useRealTimers()
    }
  })
})
