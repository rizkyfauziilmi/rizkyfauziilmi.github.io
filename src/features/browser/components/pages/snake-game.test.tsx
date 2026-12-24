// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { SnakeGame } from "@/features/browser/components/pages/snake-game"

describe("SnakeGame", () => {
  it("renders the ready board and controls", () => {
    render(<SnakeGame />)

    expect(screen.getByText("Offline arcade")).toBeInTheDocument()
    expect(screen.getByText("KSE Snake")).toBeInTheDocument()
    expect(
      screen.getByText("Press Start, or move with arrow keys or WASD to begin.")
    ).toBeInTheDocument()
    expect(
      screen.queryByText("Press Start or Enter to play.")
    ).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Start" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Restart" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Move up" })).toHaveAttribute(
      "aria-label",
      "Move up"
    )
    expect(screen.getByLabelText("KSE Snake offline game")).toBeInTheDocument()
    expect(screen.getByText(/Score 0/)).toBeInTheDocument()
    expect(screen.getByText(/Best 0/)).toBeInTheDocument()
  })

  it("starts, pauses, resumes, turns, and restarts with keyboard and buttons", async () => {
    const user = userEvent.setup()
    render(<SnakeGame />)
    const board = screen.getByLabelText("KSE Snake offline game")

    expect(screen.getByRole("button", { name: "Move up" })).toBeDisabled()
    fireEvent.keyDown(board, { key: "ArrowUp", ctrlKey: true })
    fireEvent.keyDown(board, { key: "ArrowUp", altKey: true })
    fireEvent.keyDown(board, { key: "ArrowUp", metaKey: true })
    expect(
      screen.getByText("Press Start, or move with arrow keys or WASD to begin.")
    ).toBeInTheDocument()

    fireEvent.keyDown(board, { key: "p" })
    fireEvent.keyDown(board, { key: "x" })
    expect(
      screen.getByText("Press Start, or move with arrow keys or WASD to begin.")
    ).toBeInTheDocument()

    fireEvent.keyDown(board, { key: "ArrowUp" })
    expect(
      screen.getByText("Running — use arrow keys or WASD.")
    ).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Move up" })).toBeEnabled()

    await user.click(screen.getByRole("button", { name: "Move up" }))
    await user.click(screen.getByRole("button", { name: "Move left" }))
    await user.click(screen.getByRole("button", { name: "Move down" }))
    await user.click(screen.getByRole("button", { name: "Move right" }))
    expect(
      screen.getByText("Running — use arrow keys or WASD.")
    ).toBeInTheDocument()

    const pauseButton = screen.getByRole("button", { name: "Pause" })
    fireEvent.keyDown(pauseButton, { key: "p" })
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument()

    fireEvent.keyDown(board, { key: "p" })
    expect(screen.getByText("Paused — press P to resume.")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Resume" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Move up" })).toBeDisabled()

    fireEvent.keyDown(board, { key: "ArrowDown" })
    expect(screen.getByText("Paused — press P to resume.")).toBeInTheDocument()

    fireEvent.keyDown(board, { key: "P" })
    expect(
      screen.getByText("Running — use arrow keys or WASD.")
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Pause" }))
    expect(screen.getByText("Paused — press P to resume.")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Resume" }))
    expect(
      screen.getByText("Running — use arrow keys or WASD.")
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Restart" }))
    expect(
      screen.getByText("Running — use arrow keys or WASD.")
    ).toBeInTheDocument()
    expect(screen.getByText(/Score 0/)).toBeInTheDocument()

    const input = document.createElement("input")
    board.appendChild(input)
    fireEvent.keyDown(input, { key: "p" })
    expect(
      screen.getByText("Running — use arrow keys or WASD.")
    ).toBeInTheDocument()
    board.removeChild(input)

    const grid = screen.getByRole("img", { name: /Snake board/ })
    await user.click(grid)
    expect(board).toHaveFocus()
  })

  it("ticks while running, scores food, and keeps best score across pauses", () => {
    vi.useFakeTimers()
    const random = vi.spyOn(Math, "random").mockReturnValue(134 / 253)
    render(<SnakeGame />)

    fireEvent.click(screen.getByRole("button", { name: "Start" }))
    expect(screen.getByText(/Score 0/)).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(130)
    })
    expect(screen.getByText(/Score 1/)).toBeInTheDocument()
    expect(screen.getByText(/Best 1/)).toBeInTheDocument()
    expect(
      screen.getByText("Running — use arrow keys or WASD.")
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Pause" }))
    act(() => {
      vi.advanceTimersByTime(2000)
    })
    expect(screen.getByText(/Score 1/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Resume" }))
    act(() => {
      vi.advanceTimersByTime(130)
    })
    expect(screen.getByText(/Score/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Restart" }))
    expect(screen.getByText(/Score 0/)).toBeInTheDocument()
    expect(screen.getByText(/Best/)).toBeInTheDocument()

    random.mockRestore()
    vi.useRealTimers()
  })
})
