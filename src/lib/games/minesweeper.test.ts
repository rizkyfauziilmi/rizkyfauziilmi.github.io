import {
  createMinesweeper,
  MINESWEEPER_MINES,
  revealMinesweeper,
  toggleFlagMinesweeper,
  type MinesweeperState,
} from "@/lib/games/minesweeper"

function makeBoard(size: number, mineIndices: number[]): MinesweeperState {
  const state = createMinesweeper(size, mineIndices.length)
  const cells = state.cells.map((cell, index) => ({
    ...cell,
    mine: mineIndices.includes(index),
  }))
  return {
    ...state,
    status: "playing",
    cells: cells.map((cell, index) => {
      if (cell.mine) return cell
      const row = Math.floor(index / size)
      const column = index % size
      let adjacent = 0
      for (let dr = -1; dr <= 1; dr += 1) {
        for (let dc = -1; dc <= 1; dc += 1) {
          if (dr === 0 && dc === 0) continue
          const r = row + dr
          const c = column + dc
          if (r < 0 || r >= size || c < 0 || c >= size) continue
          if (mineIndices.includes(r * size + c)) adjacent += 1
        }
      }
      return { ...cell, adjacent }
    }),
  }
}

describe("Minefield logic", () => {
  it("creates an unstarted board with no mines placed", () => {
    const game = createMinesweeper()
    expect(game.status).toBe("ready")
    expect(game.cells).toHaveLength(81)
    expect(game.mineCount).toBe(MINESWEEPER_MINES)
    expect(game.cells.every((cell) => !cell.mine && !cell.revealed)).toBe(true)
  })

  it("places mines lazily so the first click and its neighbors are safe", () => {
    const game = createMinesweeper()
    const firstClick = 40
    const revealed = revealMinesweeper(game, firstClick, () => 0.5)
    expect(revealed.status).toBe("playing")
    expect(revealed.cells.filter((cell) => cell.mine)).toHaveLength(
      MINESWEEPER_MINES
    )

    const row = Math.floor(firstClick / 9)
    const column = firstClick % 9
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        const r = row + dr
        const c = column + dc
        if (r < 0 || r >= 9 || c < 0 || c >= 9) continue
        expect(revealed.cells[r * 9 + c].mine).toBe(false)
      }
    }
    expect(revealed.cells[firstClick].revealed).toBe(true)
  })

  it("floods open zero cells and stops at numbered cells", () => {
    const board = makeBoard(4, [0])
    const opened = revealMinesweeper(board, 15)
    expect(opened.status).toBe("won")
    expect(opened.cells[15].revealed).toBe(true)
    expect(opened.cells[10].adjacent).toBe(0)
    expect(opened.cells[10].revealed).toBe(true)
    expect(opened.cells[5].adjacent).toBe(1)
    expect(opened.cells[5].revealed).toBe(true)
    expect(opened.cells[1].adjacent).toBe(1)
    expect(opened.cells[1].revealed).toBe(true)
    expect(opened.cells[0].revealed).toBe(false)
  })

  it("reveals all mines and loses when a mine is opened", () => {
    const board = makeBoard(4, [0, 15])
    const lost = revealMinesweeper(board, 0)
    expect(lost.status).toBe("lost")
    expect(lost.cells[0].revealed).toBe(true)
    expect(lost.cells[15].revealed).toBe(true)
    expect(revealMinesweeper(lost, 3)).toBe(lost)
  })

  it("wins once every safe cell is revealed", () => {
    const board = makeBoard(2, [0])
    const first = revealMinesweeper(board, 3)
    expect(first.status).toBe("playing")
    const second = revealMinesweeper(first, 1)
    expect(second.status).toBe("playing")
    const won = revealMinesweeper(second, 2)
    expect(won.status).toBe("won")
    expect(won.cells[1].revealed).toBe(true)
    expect(won.cells[2].revealed).toBe(true)
    expect(won.cells[0].revealed).toBe(false)
    expect(revealMinesweeper(won, 2)).toBe(won)
  })

  it("toggles flags only on hidden cells while in progress", () => {
    const board = makeBoard(3, [0])
    const flagged = toggleFlagMinesweeper(board, 4)
    expect(flagged.cells[4].flagged).toBe(true)
    expect(revealMinesweeper(flagged, 4)).toBe(flagged)
    const unflagged = toggleFlagMinesweeper(flagged, 4)
    expect(unflagged.cells[4].flagged).toBe(false)

    const revealed = revealMinesweeper(board, 8)
    expect(toggleFlagMinesweeper(revealed, 8)).toBe(revealed)

    const lost = revealMinesweeper(board, 0)
    expect(toggleFlagMinesweeper(lost, 4)).toBe(lost)
    const won = revealMinesweeper(
      revealMinesweeper(revealMinesweeper(makeBoard(2, [0]), 3), 1),
      2
    )
    expect(toggleFlagMinesweeper(won, 2)).toBe(won)
    expect(toggleFlagMinesweeper(board, 99)).toBe(board)
  })
})
