/** Default grid width and height for the Snake game. */
export const SNAKE_SIZE = 16

export type Direction = "up" | "down" | "left" | "right"

export type Point = {
  x: number
  y: number
}

export type SnakeStatus = "ready" | "running" | "paused" | "over" | "won"

export type SnakeState = {
  size: number
  snake: Point[]
  food: Point | null
  direction: Direction
  queuedDirection: Direction
  score: number
  status: SnakeStatus
}

const DELTAS: Record<Direction, Point> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
}

const OPPOSITE: Record<Direction, Direction> = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
}

function pointKey(point: Point): string {
  return `${point.x},${point.y}`
}

/**
 * Picks a random free cell for food, or `null` when the board is full.
 * `random` is injectable for deterministic tests.
 */
export function spawnFood(
  snake: Point[],
  size: number,
  random: () => number = Math.random
): Point | null {
  const occupied = new Set(snake.map(pointKey))
  const free: Point[] = []

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const point = { x, y }
      if (!occupied.has(pointKey(point))) {
        free.push(point)
      }
    }
  }

  if (free.length === 0) return null
  const index = Math.min(free.length - 1, Math.floor(random() * free.length))
  return free[index]
}

/** Creates a centered three-segment snake in the `ready` state. */
export function createSnakeGame(
  size: number = SNAKE_SIZE,
  random: () => number = Math.random
): SnakeState {
  const center = Math.floor(size / 2)
  const snake: Point[] = [
    { x: center, y: center },
    { x: center - 1, y: center },
    { x: center - 2, y: center },
  ]

  return {
    size,
    snake,
    food: spawnFood(snake, size, random),
    direction: "right",
    queuedDirection: "right",
    score: 0,
    status: "ready",
  }
}

/** Queues a direction change while running, ignoring reversals and no-ops. */
export function applySnakeDirection(
  state: SnakeState,
  nextDirection: Direction
): SnakeState {
  if (state.status !== "running") return state
  // Compare with the last applied direction so two quick key presses cannot reverse into the neck before a tick.
  if (nextDirection === OPPOSITE[state.direction]) return state
  if (nextDirection === state.queuedDirection) return state
  return { ...state, queuedDirection: nextDirection }
}

/**
 * Advances one tick: wraps across edges, grows and scores on food, and ends
 * the game on self-collision or when the snake fills the board.
 */
export function stepSnake(
  state: SnakeState,
  random: () => number = Math.random
): SnakeState {
  if (state.status !== "running") return state

  const direction = state.queuedDirection
  const delta = DELTAS[direction]
  const head = state.snake[0]
  const nextHead = {
    // Opposite-edge wrap: crossing a wall moves the head to the matching cell on the other side.
    x: (head.x + delta.x + state.size) % state.size,
    y: (head.y + delta.y + state.size) % state.size,
  }
  const eats =
    state.food !== null &&
    nextHead.x === state.food.x &&
    nextHead.y === state.food.y
  // On a non-growing move the tail leaves its cell first, so moving into that cell is legal.
  const body = eats ? state.snake : state.snake.slice(0, -1)
  const nextKey = pointKey(nextHead)

  if (body.some((point) => pointKey(point) === nextKey)) {
    return {
      ...state,
      direction,
      queuedDirection: direction,
      status: "over",
    }
  }

  const snake = [nextHead, ...body]
  if (!eats) {
    return {
      ...state,
      snake,
      direction,
      queuedDirection: direction,
    }
  }

  const score = state.score + 1
  const food = spawnFood(snake, state.size, random)
  if (!food) {
    return {
      ...state,
      snake,
      direction,
      queuedDirection: direction,
      food: null,
      score,
      status: "won",
    }
  }

  return {
    ...state,
    snake,
    direction,
    queuedDirection: direction,
    food,
    score,
  }
}

/** Returns the tick interval in milliseconds, speeding up as score rises. */
export function getSnakeTickMs(score: number): number {
  return Math.max(70, 130 - Math.floor(score / 3) * 10)
}
