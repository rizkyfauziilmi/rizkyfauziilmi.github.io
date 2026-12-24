// @vitest-environment jsdom
import { act, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { SessionActionsHost } from "@/features/session/components/actions/session-actions-host"
import { useSessionStore } from "@/store/session"

describe("SessionActionsHost", () => {
  it("stays closed until the store opens session actions", () => {
    const { rerender } = render(<SessionActionsHost />)
    expect(
      screen.queryByRole("dialog", { name: "Session actions" })
    ).not.toBeInTheDocument()

    act(() => {
      useSessionStore.getState().openSessionActions()
    })
    rerender(<SessionActionsHost />)
    expect(
      screen.getByRole("dialog", { name: "Session actions" })
    ).toBeInTheDocument()
  })

  it("closes the overlay through the store and wires lock, logout, and shutdown", async () => {
    const user = userEvent.setup()
    act(() => {
      useSessionStore.setState({ screen: "desktop", sessionActionsOpen: true })
    })
    render(<SessionActionsHost />)

    await user.keyboard("{Escape}")
    expect(useSessionStore.getState().sessionActionsOpen).toBe(false)

    const reopen = () => {
      act(() => {
        useSessionStore.getState().openSessionActions()
      })
    }

    reopen()
    await user.click(screen.getByRole("button", { name: "Lock" }))
    expect(useSessionStore.getState().screen).toBe("lock")
    expect(useSessionStore.getState().sessionActionsOpen).toBe(false)

    reopen()
    await user.click(screen.getByRole("button", { name: "Logout" }))
    await user.click(screen.getByRole("button", { name: "Confirm logout" }))
    expect(useSessionStore.getState().screen).toBe("logout")

    reopen()
    await user.click(screen.getByRole("button", { name: "Shutdown" }))
    await user.click(screen.getByRole("button", { name: "Confirm shutdown" }))
    expect(useSessionStore.getState().screen).toBe("shutdown")
  })
})
