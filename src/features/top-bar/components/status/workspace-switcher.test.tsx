// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { WorkspaceSwitcher } from "@/features/top-bar/components/status/workspace-switcher"

describe("WorkspaceSwitcher", () => {
  it("renders five workspaces and moves the active indicator", async () => {
    const user = userEvent.setup()
    render(<WorkspaceSwitcher />)

    const buttons = [1, 2, 3, 4, 5].map((workspace) =>
      screen.getByRole("button", { name: `Workspace ${workspace}` })
    )
    expect(buttons[0]).toHaveAttribute("aria-pressed", "true")
    expect(
      buttons
        .slice(1)
        .every((button) => button.getAttribute("aria-pressed") === "false")
    ).toBe(true)

    await user.click(buttons[2])

    expect(buttons[0]).toHaveAttribute("aria-pressed", "false")
    expect(buttons[2]).toHaveAttribute("aria-pressed", "true")
  })
})
