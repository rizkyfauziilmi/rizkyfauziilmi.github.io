// @vitest-environment jsdom
import { act, render, screen } from "@testing-library/react"

import { ThemeProvider } from "@/components/theme-provider"
import { DesktopLayout } from "@/layouts/desktop-layout"
import { useSessionStore } from "@/store/session"

describe("DesktopLayout", () => {
  it("renders the shell and marks it inert unless the desktop is active", () => {
    const { container, unmount } = render(
      <ThemeProvider disableTransitionOnChange={false}>
        <DesktopLayout />
      </ThemeProvider>
    )
    const shell = container.firstElementChild?.firstElementChild as HTMLElement

    expect(shell).toHaveAttribute("inert")
    expect(shell).toHaveAttribute("aria-hidden", "true")

    act(() => {
      useSessionStore.setState({ screen: "desktop" })
    })
    expect(shell).not.toHaveAttribute("inert")
    expect(shell).toHaveAttribute("aria-hidden", "false")
    expect(screen.getByRole("banner")).toBeInTheDocument()
    expect(screen.getByRole("list", { name: "Dock" })).toBeInTheDocument()

    unmount()
  })
})
