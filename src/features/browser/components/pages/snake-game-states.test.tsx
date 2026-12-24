// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react"

import { SnakeGame } from "@/features/browser/components/pages/snake-game"
import { stepSnake } from "@/features/browser/lib/snake"

vi.mock("@/features/browser/lib/snake", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/features/browser/lib/snake")>()
  return {
    ...actual,
    stepSnake: vi.fn(actual.stepSnake),
  }
})

const mockedStep = vi.mocked(stepSnake)

describe("SnakeGame end states", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    mockedStep.mockReset()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("shows game-over copy, updates best score, and restarts via Play again or keys", () => {
    render(<SnakeGame />)

    fireEvent.click(screen.getByRole("button", { name: "Start" }))
    mockedStep.mockImplementationOnce((state) => ({
      ...state,
      status: "over",
      score: 5,
    }))

    act(() => {
      vi.advanceTimersByTime(130)
    })

    expect(screen.getByText(/Score 5/)).toBeInTheDocument()
    expect(screen.getByText(/Best 5/)).toBeInTheDocument()
    expect(
      screen.getByText("Game over — your snake hit itself at score 5.")
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Play again" }))
    expect(
      screen.getByText("Running — use arrow keys or WASD.")
    ).toBeInTheDocument()
    expect(screen.getByText(/Score 0/)).toBeInTheDocument()
    expect(screen.getByText(/Best 5/)).toBeInTheDocument()

    mockedStep.mockImplementationOnce((state) => ({
      ...state,
      status: "over",
      score: 2,
    }))
    act(() => {
      vi.advanceTimersByTime(130)
    })
    expect(
      screen.getByText("Game over — your snake hit itself at score 2.")
    ).toBeInTheDocument()

    const board = screen.getByLabelText("KSE Snake offline game")
    fireEvent.keyDown(board, { key: "ArrowLeft" })
    expect(
      screen.getByText("Running — use arrow keys or WASD.")
    ).toBeInTheDocument()
    expect(screen.getByText(/Best 5/)).toBeInTheDocument()
  })

  it("shows the won copy and restarts a fresh game", () => {
    render(<SnakeGame />)

    fireEvent.click(screen.getByRole("button", { name: "Start" }))
    mockedStep.mockImplementationOnce((state) => ({
      ...state,
      status: "won",
      score: 255,
    }))

    act(() => {
      vi.advanceTimersByTime(130)
    })

    expect(screen.getByText("Board filled — you win!")).toBeInTheDocument()
    expect(screen.getByText(/Best 255/)).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Play again" })
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Play again" }))
    expect(
      screen.getByText("Running — use arrow keys or WASD.")
    ).toBeInTheDocument()
  })
})
