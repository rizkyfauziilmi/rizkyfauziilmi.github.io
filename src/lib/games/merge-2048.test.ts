import {
  createGame2048,
  moveGame2048,
  slideLine,
  type Game2048State,
} from "@/lib/games/merge-2048"

function sequenceRandom(values: number[]) {
  let index = 0
  return () => {
    const value = values[Math.min(index, values.length - 1)] ?? 0
    index += 1
    return value
  }
}

describe("Merge 2048 logic", () => {
  it("slides and merges each tile at most once per line", () => {
    expect(slideLine([2, 2, 2, 2])).toEqual({
      line: [4, 4, 0, 0],
      score: 8,
    })
    expect(slideLine([4, 4, 8, 8])).toEqual({
      line: [8, 16, 0, 0],
      score: 24,
    })
    expect(slideLine([2, 0, 2, 4])).toEqual({
      line: [4, 4, 0, 0],
      score: 4,
    })
    expect(slideLine([0, 0, 0, 0])).toEqual({
      line: [0, 0, 0, 0],
      score: 0,
    })
  })

  it("creates a board with two deterministic starter tiles", () => {
    const game = createGame2048(sequenceRandom([0, 0.5, 0, 0.5]))
    expect(game.cells.filter((value) => value !== 0)).toHaveLength(2)
    expect(game.status).toBe("playing")
    expect(game.won).toBe(false)
    expect(game.score).toBe(0)
  })

  it("spawns a 4 when the random value is high", () => {
    const game = createGame2048(sequenceRandom([0, 0.95]))
    expect(game.cells.filter((value) => value !== 0)).toHaveLength(2)
    expect(game.cells).toEqual(expect.arrayContaining([4, 4]))
  })

  it("moves in all four directions and spawns only on change", () => {
    const base: Game2048State = {
      cells: [2, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      score: 0,
      status: "playing",
      won: false,
    }
    const left = moveGame2048(base, "left", sequenceRandom([0, 0.5]))
    expect(left.cells.slice(0, 4)).toEqual([4, 2, 0, 0])
    expect(left.score).toBe(4)

    const right = moveGame2048(base, "right", sequenceRandom([0, 0.5]))
    expect(right.cells.slice(0, 4)).toEqual([2, 0, 0, 4])

    const vertical: Game2048State = {
      ...base,
      cells: [2, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0],
    }
    const up = moveGame2048(vertical, "up", sequenceRandom([0, 0.5]))
    expect(up.cells.slice(0, 2)).toEqual([4, 2])
    const down = moveGame2048(vertical, "down", sequenceRandom([0, 0.5]))
    expect(down.cells[12]).toBe(4)
    expect(down.cells[0]).toBe(2)

    const unchanged = moveGame2048(left, "left", sequenceRandom([0, 0.5]))
    const full = moveGame2048(
      {
        cells: Array(16)
          .fill(2)
          .map((value, index) => (index === 0 ? 4 : value)),
        score: 0,
        status: "playing",
        won: false,
      },
      "left",
      sequenceRandom([0, 0.5])
    )
    expect(full.score).toBeGreaterThan(0)
    expect(unchanged).toBe(left)
  })

  it("marks a win at 2048 and game over when no moves remain", () => {
    const winState: Game2048State = {
      cells: [1024, 1024, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      score: 0,
      status: "playing",
      won: false,
    }
    const won = moveGame2048(winState, "left", sequenceRandom([0.5, 0.5]))
    expect(won.won).toBe(true)
    expect(won.status).toBe("playing")

    const nearFull: Game2048State = {
      cells: [2, 4, 8, 2, 4, 8, 2, 4, 8, 2, 4, 2, 4, 2, 0, 8],
      score: 0,
      status: "playing",
      won: false,
    }
    const over = moveGame2048(nearFull, "right", sequenceRandom([0.5, 0.5]))
    expect(over.cells[15]).not.toBe(0)
    expect(over.status).toBe("over")
    expect(moveGame2048(over, "left", sequenceRandom([0.5]))).toBe(over)

    const horizontalPair: Game2048State = {
      cells: [2, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2, 4, 8, 16, 32],
      score: 0,
      status: "playing",
      won: false,
    }
    const stillPlaying = moveGame2048(
      horizontalPair,
      "left",
      sequenceRandom([0, 0.5])
    )
    expect(stillPlaying.status).toBe("playing")
    expect(stillPlaying.cells.slice(0, 4)).toEqual([4, 4, 8, 2])

    const verticalPair: Game2048State = {
      cells: [2, 16, 256, 4, 2, 32, 512, 8, 4, 64, 1024, 16, 8, 128, 2, 32],
      score: 0,
      status: "playing",
      won: false,
    }
    const verticalPlaying = moveGame2048(
      verticalPair,
      "up",
      sequenceRandom([0, 0.5])
    )
    expect(verticalPlaying.status).toBe("playing")
    expect(verticalPlaying.cells[0]).toBe(4)
    expect(verticalPlaying.cells[4]).toBe(4)
  })
})
