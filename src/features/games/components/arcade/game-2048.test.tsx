// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react"

import {
  Game2048,
  get2048StatusCopy,
} from "@/features/games/components/arcade/game-2048"

afterEach(() => {
  vi.restoreAllMocks()
})

describe("Game2048", () => {
  it("moves with keyboard, resets, and ignores guarded keys", () => {
    vi.spyOn(Math, "random").mockReturnValue(0)
    render(<Game2048 />)
    const card = screen.getByLabelText("Merge 2048 mini game")
    expect(card).toHaveFocus()

    expect(screen.getByText("Score 0")).toBeInTheDocument()
    expect(screen.getByText(/Use arrow keys/)).toBeInTheDocument()

    fireEvent.keyDown(card, { key: "ArrowLeft" })
    expect(screen.getByText("Score 4")).toBeInTheDocument()

    fireEvent.keyDown(card, { key: "ArrowLeft", ctrlKey: true })
    fireEvent.keyDown(card, { key: "x" })
    const input = document.createElement("input")
    card.appendChild(input)
    fireEvent.keyDown(input, { key: "ArrowLeft" })
    card.removeChild(input)

    fireEvent.click(screen.getByRole("button", { name: "New game" }))
    expect(card).toHaveFocus()
    expect(screen.getByText("Score 0")).toBeInTheDocument()
  })

  it("describes win and game-over statuses", () => {
    expect(
      get2048StatusCopy({ cells: [], score: 0, status: "over", won: false })
    ).toMatch(/No moves left/)
    expect(
      get2048StatusCopy({ cells: [], score: 0, status: "playing", won: true })
    ).toMatch(/2048 reached/)
    expect(
      get2048StatusCopy({
        cells: [],
        score: 0,
        status: "playing",
        won: false,
      })
    ).toMatch(/Use arrow keys/)
  })

  it("supports swipe gestures and pointer cancellation", () => {
    vi.spyOn(Math, "random").mockReturnValue(0)
    render(<Game2048 />)
    const card = screen.getByLabelText("Merge 2048 mini game")
    const board = screen.getByRole("img", { name: /Merge 2048 board/ })

    fireEvent.pointerUp(board, { clientX: 100, clientY: 100 })
    fireEvent.pointerDown(board, { clientX: 200, clientY: 200 })
    expect(card).toHaveFocus()
    fireEvent.pointerUp(board, { clientX: 195, clientY: 198 })
    fireEvent.pointerDown(board, { clientX: 200, clientY: 200 })
    fireEvent.pointerUp(board, { clientX: 100, clientY: 200 })
    expect(screen.getByText("Score 4")).toBeInTheDocument()

    fireEvent.pointerDown(board, { clientX: 100, clientY: 100 })
    fireEvent.pointerUp(board, { clientX: 200, clientY: 100 })
    fireEvent.pointerDown(board, { clientX: 100, clientY: 100 })
    fireEvent.pointerUp(board, { clientX: 100, clientY: 200 })
    fireEvent.pointerDown(board, { clientX: 100, clientY: 100 })
    fireEvent.pointerUp(board, { clientX: 100, clientY: 0 })
    fireEvent.pointerDown(board, { clientX: 100, clientY: 100 })
    fireEvent.pointerCancel(board)
    fireEvent.pointerUp(board, { clientX: 200, clientY: 100 })
  })
})
