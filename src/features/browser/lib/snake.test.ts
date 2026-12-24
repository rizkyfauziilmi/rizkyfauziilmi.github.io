import {
  applySnakeDirection,
  createSnakeGame,
  getSnakeTickMs,
  spawnFood,
  stepSnake,
  type SnakeState,
} from "@/features/browser/lib/snake"

function makeState(
  overrides: Partial<SnakeState> & { snake: SnakeState["snake"] }
): SnakeState {
  const direction = overrides.direction ?? "right"
  return {
    size: 8,
    food: { x: 0, y: 0 },
    direction,
    queuedDirection: overrides.queuedDirection ?? direction,
    score: 0,
    status: "running",
    ...overrides,
  }
}

describe("snake game", () => {
  it("creates a ready snake with food off its body", () => {
    const game = createSnakeGame(8, () => 0)

    expect(game.status).toBe("ready")
    expect(game.snake).toHaveLength(3)
    expect(game.score).toBe(0)
    expect(game.food).not.toBeNull()
    expect(game.snake).not.toContainEqual(game.food)
  })

  it("wraps across every wall instead of ending the run", () => {
    const cases: Array<{
      head: { x: number; y: number }
      body: Array<{ x: number; y: number }>
      direction: SnakeState["direction"]
      expected: { x: number; y: number }
    }> = [
      {
        head: { x: 7, y: 3 },
        body: [
          { x: 6, y: 3 },
          { x: 5, y: 3 },
        ],
        direction: "right",
        expected: { x: 0, y: 3 },
      },
      {
        head: { x: 0, y: 3 },
        body: [
          { x: 1, y: 3 },
          { x: 2, y: 3 },
        ],
        direction: "left",
        expected: { x: 7, y: 3 },
      },
      {
        head: { x: 3, y: 7 },
        body: [
          { x: 3, y: 6 },
          { x: 3, y: 5 },
        ],
        direction: "down",
        expected: { x: 3, y: 0 },
      },
      {
        head: { x: 3, y: 0 },
        body: [
          { x: 3, y: 1 },
          { x: 3, y: 2 },
        ],
        direction: "up",
        expected: { x: 3, y: 7 },
      },
    ]

    for (const item of cases) {
      const next = stepSnake(
        makeState({
          snake: [item.head, ...item.body],
          direction: item.direction,
          food: { x: 0, y: 0 },
        })
      )
      expect(next.status).toBe("running")
      expect(next.snake[0]).toEqual(item.expected)
    }
  })

  it("grows, scores, and respawns food when eating", () => {
    const state = makeState({
      snake: [
        { x: 2, y: 2 },
        { x: 1, y: 2 },
        { x: 0, y: 2 },
      ],
      food: { x: 3, y: 2 },
    })
    const next = stepSnake(state, () => 0)

    expect(next.score).toBe(1)
    expect(next.snake).toHaveLength(4)
    expect(next.snake[0]).toEqual({ x: 3, y: 2 })
    expect(next.food).toEqual({ x: 0, y: 0 })
    expect(next.food).not.toBeNull()
    expect(next.snake).not.toContainEqual(next.food)
  })

  it("ends the game when the snake hits its own body", () => {
    const state = makeState({
      snake: [
        { x: 2, y: 2 },
        { x: 2, y: 3 },
        { x: 3, y: 3 },
        { x: 3, y: 2 },
        { x: 3, y: 1 },
      ],
      direction: "right",
      food: { x: 0, y: 0 },
    })
    const next = stepSnake(state)

    expect(next.status).toBe("over")
    expect(next.snake).toEqual(state.snake)
  })

  it("allows moving into the cell the tail is leaving", () => {
    const state = makeState({
      snake: [
        { x: 1, y: 1 },
        { x: 1, y: 2 },
        { x: 2, y: 2 },
        { x: 2, y: 1 },
      ],
      direction: "right",
      food: { x: 0, y: 0 },
    })
    const next = stepSnake(state)

    expect(next.status).toBe("running")
    expect(next.snake[0]).toEqual({ x: 2, y: 1 })
    expect(next.snake).toHaveLength(4)
  })

  it("ignores reverse turns, including two quick turns before a tick", () => {
    const state = makeState({
      snake: [
        { x: 4, y: 4 },
        { x: 3, y: 4 },
        { x: 2, y: 4 },
      ],
      direction: "right",
    })

    expect(applySnakeDirection(state, "left")).toBe(state)
    const turned = applySnakeDirection(state, "up")
    expect(turned.queuedDirection).toBe("up")
    expect(applySnakeDirection(turned, "left")).toBe(turned)
    expect(applySnakeDirection(turned, "up")).toBe(turned)
  })

  it("returns null food when the board is full and speeds up with score", () => {
    expect(spawnFood([{ x: 0, y: 0 }], 1)).toBeNull()
    expect(getSnakeTickMs(0)).toBe(130)
    expect(getSnakeTickMs(3)).toBe(120)
    expect(getSnakeTickMs(300)).toBe(70)
  })

  it("ignores direction changes and ticks unless the game is running", () => {
    for (const status of ["ready", "paused", "over", "won"] as const) {
      const state = makeState({
        snake: [
          { x: 2, y: 2 },
          { x: 1, y: 2 },
        ],
        status,
      })
      expect(applySnakeDirection(state, "up")).toBe(state)
      expect(stepSnake(state)).toBe(state)
    }
  })

  it("wins and clears food when the snake fills the board", () => {
    const state = makeState({
      size: 2,
      snake: [
        { x: 0, y: 0 },
        { x: 0, y: 1 },
        { x: 1, y: 1 },
      ],
      food: { x: 1, y: 0 },
      direction: "right",
    })
    const next = stepSnake(state, () => 0)

    expect(next.status).toBe("won")
    expect(next.food).toBeNull()
    expect(next.score).toBe(1)
    expect(next.snake).toHaveLength(4)
  })

  it("does not turn into the cell occupied by its own neck", () => {
    const state = makeState({
      size: 4,
      snake: [
        { x: 2, y: 1 },
        { x: 2, y: 2 },
        { x: 3, y: 2 },
        { x: 3, y: 1 },
      ],
      direction: "down",
      queuedDirection: "down",
      food: { x: 0, y: 3 },
    })
    const next = stepSnake(state)

    expect(next.status).toBe("over")
  })
})
