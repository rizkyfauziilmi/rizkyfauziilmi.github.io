// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react"

import { MinesweeperGame } from "@/features/games/components/arcade/minesweeper-game"
import { createMinesweeper, revealMinesweeper } from "@/lib/games/minesweeper"

function cellButton(row: number, column: number) {
  return screen.getByRole("button", {
    name: new RegExp(`^Row ${row}, column ${column},`),
  })
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe("MinesweeperGame", () => {
  it("reveals cells, flags with right-click and flag mode, and resets", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5)
    render(<MinesweeperGame />)

    expect(screen.getByText(/Click any cell to start/)).toBeInTheDocument()
    expect(screen.getAllByRole("button", { name: /^Row / })).toHaveLength(81)
    expect(screen.getByText("Mines 10")).toBeInTheDocument()

    fireEvent.click(cellButton(5, 5))
    expect(screen.getByText(/Clear every safe cell/)).toBeInTheDocument()

    const target = cellButton(1, 1)
    fireEvent.contextMenu(target)
    expect(cellButton(1, 1)).toHaveAccessibleName(/flagged/)
    expect(screen.getByText("Mines 9")).toBeInTheDocument()
    fireEvent.click(cellButton(1, 1))
    expect(cellButton(1, 1)).toHaveAccessibleName(/flagged/)

    fireEvent.click(screen.getByRole("button", { name: "Flag mode" }))
    expect(screen.getByRole("button", { name: "Flag mode" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )
    fireEvent.click(cellButton(9, 9))
    expect(cellButton(9, 9)).toHaveAccessibleName(/flagged/)
    fireEvent.click(cellButton(9, 9))
    expect(cellButton(9, 9)).toHaveAccessibleName(/hidden/)
    fireEvent.click(screen.getByRole("button", { name: "Flag mode" }))

    fireEvent.click(screen.getByRole("button", { name: "New game" }))
    expect(screen.getByText(/Click any cell to start/)).toBeInTheDocument()
    expect(screen.getByText("Mines 10")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Flag mode" })).toHaveAttribute(
      "aria-pressed",
      "false"
    )
  })

  it("focuses the board and operates it with the keyboard", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5)
    render(<MinesweeperGame />)
    const root = screen.getByLabelText("Minefield mini game")
    const first = cellButton(1, 1)
    expect(first).toHaveFocus()

    fireEvent.keyDown(first, { key: "ArrowRight" })
    expect(cellButton(1, 2)).toHaveFocus()
    fireEvent.keyDown(cellButton(1, 2), { key: "ArrowDown" })
    expect(cellButton(2, 2)).toHaveFocus()
    fireEvent.keyDown(cellButton(2, 2), { key: "ArrowLeft" })
    expect(cellButton(2, 1)).toHaveFocus()
    fireEvent.keyDown(cellButton(2, 1), { key: "ArrowUp" })
    expect(cellButton(1, 1)).toHaveFocus()
    fireEvent.keyDown(cellButton(1, 1), { key: "ArrowUp" })
    expect(cellButton(1, 1)).toHaveFocus()
    fireEvent.keyDown(cellButton(1, 1), {
      key: "ArrowRight",
      ctrlKey: true,
    })
    expect(cellButton(1, 1)).toHaveFocus()
    fireEvent.keyDown(cellButton(1, 1), { key: "x" })
    expect(cellButton(1, 1)).toHaveFocus()

    fireEvent.keyDown(cellButton(1, 1), { key: "f" })
    expect(screen.getByRole("button", { name: "Flag mode" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )
    fireEvent.keyDown(cellButton(1, 1), { key: "f" })
    expect(screen.getByRole("button", { name: "Flag mode" })).toHaveAttribute(
      "aria-pressed",
      "false"
    )

    fireEvent.click(cellButton(1, 1))
    expect(cellButton(1, 1)).toBeDisabled()
    expect(document.activeElement).not.toBe(cellButton(1, 1))
    expect(document.activeElement).toHaveAccessibleName(/^Row /)
    expect(root).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "New game" }))
    expect(cellButton(1, 1)).toHaveFocus()
  })

  it("shows loss and win states in the UI", () => {
    const random = vi.spyOn(Math, "random").mockReturnValue(0)
    render(<MinesweeperGame />)

    fireEvent.click(cellButton(5, 5))
    const board = revealMinesweeper(createMinesweeper(), 40, () => 0)
    const mineIndex = board.cells.findIndex((cell) => cell.mine)
    const mineRow = Math.floor(mineIndex / 9) + 1
    const mineColumn = (mineIndex % 9) + 1
    fireEvent.click(cellButton(mineRow, mineColumn))
    expect(screen.getByText(/Boom! You hit a mine/)).toBeInTheDocument()
    expect(cellButton(mineRow, mineColumn)).toBeDisabled()
    expect(screen.getByLabelText("Minefield mini game")).toHaveFocus()

    random.mockReturnValue(0)
    fireEvent.click(screen.getByRole("button", { name: "New game" }))
    fireEvent.click(cellButton(5, 5))
    for (const [index, cell] of board.cells.entries()) {
      if (cell.mine || cell.revealed) continue
      const row = Math.floor(index / 9) + 1
      const column = (index % 9) + 1
      fireEvent.click(cellButton(row, column))
    }
    expect(screen.getByText(/Field cleared/)).toBeInTheDocument()
  })
})
