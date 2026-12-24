// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { ShutdownButton } from "@/features/session/components/actions/shutdown-button"
import { useSessionStore } from "@/store/session"

describe("ShutdownButton", () => {
  it("opens the confirmation dialog and can cancel it", async () => {
    const user = userEvent.setup()
    render(<ShutdownButton />)

    await user.click(screen.getByRole("button", { name: "Shut down" }))
    expect(
      await screen.findByText("This will close the site and end your session.")
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Cancel" }))
    expect(
      screen.queryByText("This will close the site and end your session.")
    ).not.toBeInTheDocument()
    expect(useSessionStore.getState().screen).toBe("lock")
  })

  it("shuts the session down when confirmed", async () => {
    const user = userEvent.setup()
    render(<ShutdownButton />)

    await user.click(screen.getByRole("button", { name: "Shut down" }))
    const confirm = await screen.findByRole("button", { name: "Shut down" })
    const buttons = screen.getAllByRole("button", { name: "Shut down" })
    await user.click(buttons[buttons.length - 1] ?? confirm)

    expect(useSessionStore.getState().screen).toBe("shutdown")
  })
})
