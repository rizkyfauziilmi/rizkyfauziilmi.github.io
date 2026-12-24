// @vitest-environment jsdom
import { act, render, screen } from "@testing-library/react"

import { SessionOverlay } from "@/features/session/components/screens/session-overlay"
import { useSessionStore } from "@/store/session"

describe("SessionOverlay", () => {
  it("renders nothing on the desktop", () => {
    act(() => {
      useSessionStore.setState({ screen: "desktop" })
    })
    const { container } = render(<SessionOverlay />)
    expect(container).toBeEmptyDOMElement()
  })

  it("switches between lock, logout, and shutdown screens", () => {
    act(() => {
      useSessionStore.setState({ screen: "lock" })
    })
    const { rerender } = render(<SessionOverlay />)
    expect(
      screen.getByRole("dialog", { name: "Lock screen" })
    ).toBeInTheDocument()

    act(() => {
      useSessionStore.setState({ screen: "logout" })
    })
    rerender(<SessionOverlay />)
    expect(
      screen.getByRole("dialog", { name: "Choose a user" })
    ).toBeInTheDocument()

    act(() => {
      useSessionStore.setState({ screen: "shutdown" })
    })
    rerender(<SessionOverlay />)
    expect(
      screen.getByRole("status", { name: "Shutting down" })
    ).toBeInTheDocument()
    expect(screen.getByText("Shutting down…")).toBeInTheDocument()
    expect(
      screen.getByText("Closing the session and powering off.")
    ).toBeInTheDocument()
  })
})
