// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { GameArcade } from "@/features/games/components/arcade/game-arcade"

vi.mock("motion/react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("motion/react")>()
  return {
    ...actual,
    useReducedMotion: () => true,
  }
})

describe("GameArcade with reduced motion", () => {
  it("navigates pages and plays a game without animations", async () => {
    const user = userEvent.setup()
    const onExit = vi.fn()
    render(<GameArcade onExit={onExit} />)
    expect(screen.getByRole("region", { name: "Pocket Arcade" })).toHaveFocus()

    await user.click(screen.getByRole("button", { name: "Start game" }))
    await screen.findByRole("heading", { level: 2, name: "Choose a game" })
    await user.click(screen.getByRole("button", { name: "Play Memory Match" }))
    await screen.findByRole("heading", { level: 2, name: "Memory Match" })

    fireEvent.keyDown(window, { key: "Escape" })
    await screen.findByRole("heading", { level: 2, name: "Choose a game" })
    await user.click(screen.getByRole("button", { name: "Back" }))
    await screen.findByRole("heading", { level: 2, name: "Main menu" })

    await user.click(screen.getByRole("button", { name: "Settings" }))
    await screen.findByRole("heading", { level: 2, name: "Settings" })
    await user.click(screen.getByRole("button", { name: "Back" }))
    await screen.findByRole("heading", { level: 2, name: "Main menu" })

    await user.click(screen.getByRole("button", { name: "Exit game" }))
    expect(onExit).toHaveBeenCalledTimes(1)
  })
})
