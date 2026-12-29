/** Side length of the Merge 2048 board. */
export const GAME_2048_SIZE = 4

export type Direction2048 = "left" | "right" | "up" | "down"

export type Game2048Status = "playing" | "over"

export type Game2048State = {
  cells: number[]
  score: number
  status: Game2048Status
  won: boolean
}

type LineResult = {
  line: number[]
  score: number
}

/** Collapses and merges one line toward index zero, merging each tile once. */
export function slideLine(line: number[]): LineResult {
  const tiles = line.filter((value) => value !== 0)
  const merged: number[] = []
  let score = 0
  for (let index = 0; index < tiles.length; index += 1) {
    const value = tiles[index]
    if (index + 1 < tiles.length && tiles[index + 1] === value) {
      const total = value * 2
      merged.push(total)
      score += total
      index += 1
    } else {
      merged.push(value)
    }
  }
  while (merged.length < GAME_2048_SIZE) merged.push(0)
  return { line: merged, score }
}

function addRandomTile(cells: number[], random: () => number): number[] {
  const empty: number[] = []
  cells.forEach((value, index) => {
    if (value === 0) empty.push(index)
  })
  if (empty.length === 0) return cells
  const pick = Math.min(empty.length - 1, Math.floor(random() * empty.length))
  const next = [...cells]
  next[empty[pick]] = random() < 0.9 ? 2 : 4
  return next
}

/** Creates a playing board with two starter tiles. */
export function createGame2048(
  random: () => number = Math.random
): Game2048State {
  let cells: number[] = Array(GAME_2048_SIZE * GAME_2048_SIZE).fill(0)
  cells = addRandomTile(cells, random)
  cells = addRandomTile(cells, random)
  return { cells, score: 0, status: "playing", won: false }
}

function hasAvailableMove(cells: number[]) {
  if (cells.some((value) => value === 0)) return true
  for (let row = 0; row < GAME_2048_SIZE; row += 1) {
    for (let column = 0; column < GAME_2048_SIZE; column += 1) {
      const index = row * GAME_2048_SIZE + column
      const value = cells[index]
      if (column + 1 < GAME_2048_SIZE && cells[index + 1] === value) {
        return true
      }
      if (row + 1 < GAME_2048_SIZE && cells[index + GAME_2048_SIZE] === value) {
        return true
      }
    }
  }
  return false
}

function lineIndices(direction: Direction2048): number[][] {
  const lines: number[][] = []
  for (let index = 0; index < GAME_2048_SIZE; index += 1) {
    const line: number[] = []
    for (let offset = 0; offset < GAME_2048_SIZE; offset += 1) {
      if (direction === "left") {
        line.push(index * GAME_2048_SIZE + offset)
      } else if (direction === "right") {
        line.push(index * GAME_2048_SIZE + (GAME_2048_SIZE - 1 - offset))
      } else if (direction === "up") {
        line.push(offset * GAME_2048_SIZE + index)
      } else {
        line.push((GAME_2048_SIZE - 1 - offset) * GAME_2048_SIZE + index)
      }
    }
    lines.push(line)
  }
  return lines
}

/**
 * Slides and merges every tile in a direction, then spawns a tile only when
 * the board actually changed.
 */
export function moveGame2048(
  state: Game2048State,
  direction: Direction2048,
  random: () => number = Math.random
): Game2048State {
  if (state.status === "over") return state
  const cells = [...state.cells]
  let score = state.score
  let moved = false

  for (const indices of lineIndices(direction)) {
    const result = slideLine(indices.map((index) => cells[index]))
    score += result.score
    result.line.forEach((value, offset) => {
      const target = indices[offset]
      if (cells[target] !== value) moved = true
      cells[target] = value
    })
  }

  if (!moved) return state
  const nextCells = addRandomTile(cells, random)
  const won = state.won || nextCells.some((value) => value === 2048)
  return {
    cells: nextCells,
    score,
    won,
    status: hasAvailableMove(nextCells) ? "playing" : "over",
  }
}
