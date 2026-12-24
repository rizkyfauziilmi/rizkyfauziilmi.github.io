// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { LogoutScreen } from "@/features/session/components/screens/logout-screen"
import { getInitials } from "@/lib/common/initials"
import { USER } from "@/lib/session/profile"
import { useSessionStore } from "@/store/session"

describe("LogoutScreen", () => {
  it("renders only user selection items with the shadcn Item primitive", () => {
    const { container } = render(<LogoutScreen />)

    const dialog = screen.getByRole("dialog", { name: "Choose a user" })
    expect(dialog).toHaveAttribute("aria-modal", "true")
    expect(dialog).not.toHaveClass("opacity-0")
    expect(screen.getByText("Choose a user")).toBeInTheDocument()
    expect(screen.getAllByText(USER.name).length).toBeGreaterThan(0)
    expect(container.querySelector('[data-slot="item-group"]')).not.toBeNull()
    expect(container.querySelector('[data-slot="item"]')).not.toBeNull()
    expect(container.querySelector('[data-slot="avatar"]')).not.toBeNull()
    expect(screen.getAllByText(getInitials(USER.name)).length).toBeGreaterThan(
      0
    )

    const signIn = screen.getByRole("button", {
      name: `Sign in as ${USER.name}`,
    })
    expect(signIn).toHaveClass("h-auto")
    expect(signIn).not.toHaveClass("h-8")
    expect(
      screen.getByRole("button", { name: "Shut down" })
    ).toBeInTheDocument()
    expect(screen.queryByPlaceholderText("Password")).not.toBeInTheDocument()
    expect(screen.queryByLabelText("Password")).not.toBeInTheDocument()
  })

  it("returns to the lock screen when a user is selected", async () => {
    const user = userEvent.setup()
    render(<LogoutScreen />)

    await user.click(
      screen.getByRole("button", { name: `Sign in as ${USER.name}` })
    )

    expect(useSessionStore.getState().screen).toBe("lock")
  })
})
