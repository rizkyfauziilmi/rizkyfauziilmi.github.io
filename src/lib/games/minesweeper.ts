/** Board side length for Minefield. */
export const MINESWEEPER_SIZE = 9
/** Mine count for Minefield. */
export const MINESWEEPER_MINES = 10

export type MinesweeperStatus = "ready" | "playing" | "won" | "lost"

export type MinesweeperCell = {
  mine: boolean
  adjacent: number
  revealed: boolean
  flagged: boolean
}

export type MinesweeperState = {
  size: number
  mineCount: number
  cells: MinesweeperCell[]
  status: MinesweeperStatus
}

function getNeighbors(index: number, size: number): number[] {
  const row = Math.floor(index / size)
  const column = index % size
  const neighbors: number[] = []
  for (let rowOffset = -1; rowOffset <= 1; rowOffset += 1) {
    for (let columnOffset = -1; columnOffset <= 1; columnOffset += 1) {
      if (rowOffset === 0 && columnOffset === 0) continue
      const nextRow = row + rowOffset
      const nextColumn = column + columnOffset
      if (
        nextRow >= 0 &&
        nextRow < size &&
        nextColumn >= 0 &&
        nextColumn < size
      ) {
        neighbors.push(nextRow * size + nextColumn)
      }
    }
  }
  return neighbors
}

/** Creates an unstarted Minefield board with no mines placed yet. */
export function createMinesweeper(
  size: number = MINESWEEPER_SIZE,
  mineCount: number = MINESWEEPER_MINES
): MinesweeperState {
  return {
    size,
    mineCount,
    status: "ready",
    cells: Array.from({ length: size * size }, () => ({
      mine: false,
      adjacent: 0,
      revealed: false,
      flagged: false,
    })),
  }
}

function placeMines(
  state: MinesweeperState,
  safeIndex: number,
  random: () => number
): MinesweeperState {
  const safe = new Set([safeIndex, ...getNeighbors(safeIndex, state.size)])
  const candidates = state.cells
    .map((_, index) => index)
    .filter((index) => !safe.has(index))
  for (let index = candidates.length - 1; index > 0; index -= 1) {
    const swap = Math.min(index, Math.floor(random() * (index + 1)))
    const current = candidates[index]
    candidates[index] = candidates[swap]
    candidates[swap] = current
  }
  const mines = new Set(candidates.slice(0, state.mineCount))
  const cells = state.cells.map((cell, index) => ({
    ...cell,
    mine: mines.has(index),
  }))
  const withCounts = cells.map((cell, index) => ({
    ...cell,
    adjacent: cell.mine
      ? 0
      : getNeighbors(index, state.size).filter(
          (neighbor) => cells[neighbor].mine
        ).length,
  }))
  return { ...state, cells: withCounts, status: "playing" }
}

/**
 * Reveals a cell, placing mines lazily on the first click so the first cell
 * and its neighbors are always safe. Zero cells flood-fill.
 */
export function revealMinesweeper(
  state: MinesweeperState,
  index: number,
  random: () => number = Math.random
): MinesweeperState {
  if (state.status === "won" || state.status === "lost") return state
  const current = state.cells[index]
  if (!current || current.flagged || current.revealed) return state

  const base =
    state.status === "ready" ? placeMines(state, index, random) : state
  const target = base.cells[index]
  if (target.mine) {
    return {
      ...base,
      status: "lost",
      cells: base.cells.map((cell) =>
        cell.mine ? { ...cell, revealed: true } : cell
      ),
    }
  }

  const cells = base.cells.map((cell) => ({ ...cell }))
  const stack = [index]
  while (stack.length > 0) {
    const next = stack.pop()!
    const cell = cells[next]
    if (cell.revealed || cell.flagged || cell.mine) continue
    cell.revealed = true
    if (cell.adjacent === 0) {
      for (const neighbor of getNeighbors(next, base.size)) {
        if (!cells[neighbor].revealed) stack.push(neighbor)
      }
    }
  }

  const won = cells.every((cell) => cell.mine || cell.revealed)
  return { ...base, cells, status: won ? "won" : "playing" }
}

/** Toggles a flag on an unrevealed cell while the game is still in progress. */
export function toggleFlagMinesweeper(
  state: MinesweeperState,
  index: number
): MinesweeperState {
  if (state.status === "won" || state.status === "lost") return state
  const cell = state.cells[index]
  if (!cell || cell.revealed) return state
  return {
    ...state,
    cells: state.cells.map((item, itemIndex) =>
      itemIndex === index ? { ...item, flagged: !item.flagged } : item
    ),
  }
}
