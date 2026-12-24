// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { WindowControls } from "@/features/window-manager/components/window-controls"

describe("WindowControls", () => {
  it("renders accessible controls and invokes their handlers", async () => {
    const user = userEvent.setup()
    const onMinimize = vi.fn()
    const onMaximize = vi.fn()
    const onClose = vi.fn()

    render(
      <WindowControls
        maximized={false}
        onMinimize={onMinimize}
        onMaximize={onMaximize}
        onClose={onClose}
      />
    )

    const buttons = screen.getAllByRole("button")
    expect(buttons).toHaveLength(3)
    for (const button of buttons) {
      expect(button).toHaveAttribute("data-window-control")
    }
    expect(
      screen.queryByRole("button", { name: "Restore" })
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Minimize" }))
    await user.click(screen.getByRole("button", { name: "Maximize" }))
    await user.click(screen.getByRole("button", { name: "Close" }))

    expect(onMinimize).toHaveBeenCalledTimes(1)
    expect(onMaximize).toHaveBeenCalledTimes(1)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it("stops pointer and double-click propagation from every button", () => {
    const onPointerDown = vi.fn()
    const onDoubleClick = vi.fn()
    render(
      <div onPointerDown={onPointerDown} onDoubleClick={onDoubleClick}>
        <WindowControls
          maximized={false}
          onMinimize={() => {}}
          onMaximize={() => {}}
          onClose={() => {}}
        />
      </div>
    )

    for (const button of screen.getAllByRole("button")) {
      fireEvent.pointerDown(button)
      fireEvent.doubleClick(button)
    }

    expect(onPointerDown).not.toHaveBeenCalled()
    expect(onDoubleClick).not.toHaveBeenCalled()
  })

  it("shows restore when maximized", () => {
    render(
      <WindowControls
        maximized
        onMinimize={() => {}}
        onMaximize={() => {}}
        onClose={() => {}}
      />
    )

    expect(screen.getByRole("button", { name: "Restore" })).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Maximize" })
    ).not.toBeInTheDocument()
  })
})
