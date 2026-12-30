/** Logical board size for Brick Basher. */
export const BREAKOUT_WIDTH = 480
/** Logical board height for Brick Basher. */
export const BREAKOUT_HEIGHT = 320
/** Paddle width in board units. */
export const BREAKOUT_PADDLE_WIDTH = 76
/** Paddle height in board units. */
export const BREAKOUT_PADDLE_HEIGHT = 10
/** Paddle vertical position in board units. */
export const BREAKOUT_PADDLE_Y = 298
/** Ball radius in board units. */
export const BREAKOUT_BALL_RADIUS = 6

const BRICK_COLUMNS = 10
const BRICK_ROWS = 5
const BRICK_HEIGHT = 14
const BRICK_GAP = 5
const BRICK_MARGIN = 16
const BRICK_TOP = 36
const BRICK_WIDTH =
  (BREAKOUT_WIDTH - BRICK_MARGIN * 2 - BRICK_GAP * (BRICK_COLUMNS - 1)) /
  BRICK_COLUMNS
const BALL_SPEED = 210
const MAX_STEP_SECONDS = 1 / 30

export type BreakoutStatus = "ready" | "running" | "paused" | "over" | "won"

export type BreakoutBrick = {
  id: number
  x: number
  y: number
  width: number
  height: number
  row: number
  alive: boolean
}

export type BreakoutBall = {
  x: number
  y: number
  vx: number
  vy: number
}

export type BreakoutState = {
  status: BreakoutStatus
  paddleX: number
  ball: BreakoutBall
  bricks: BreakoutBrick[]
  score: number
  lives: number
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function createBricks(): BreakoutBrick[] {
  const bricks: BreakoutBrick[] = []
  for (let row = 0; row < BRICK_ROWS; row += 1) {
    for (let column = 0; column < BRICK_COLUMNS; column += 1) {
      bricks.push({
        id: row * BRICK_COLUMNS + column,
        x: BRICK_MARGIN + column * (BRICK_WIDTH + BRICK_GAP),
        y: BRICK_TOP + row * (BRICK_HEIGHT + BRICK_GAP),
        width: BRICK_WIDTH,
        height: BRICK_HEIGHT,
        row,
        alive: true,
      })
    }
  }
  return bricks
}

function createServingBall(paddleX: number): BreakoutBall {
  return {
    x: paddleX,
    y: BREAKOUT_PADDLE_Y - BREAKOUT_BALL_RADIUS,
    vx: 0,
    vy: 0,
  }
}

/** Creates a ready Brick Basher board with three lives and a full brick wall. */
export function createBreakoutState(): BreakoutState {
  const paddleX = BREAKOUT_WIDTH / 2
  return {
    status: "ready",
    paddleX,
    ball: createServingBall(paddleX),
    bricks: createBricks(),
    score: 0,
    lives: 3,
  }
}

/** Moves the paddle within the board and keeps a served ball attached. */
export function moveBreakoutPaddle(
  state: BreakoutState,
  x: number
): BreakoutState {
  const paddleX = clamp(
    x,
    BREAKOUT_PADDLE_WIDTH / 2,
    BREAKOUT_WIDTH - BREAKOUT_PADDLE_WIDTH / 2
  )
  if (state.status === "ready") {
    return {
      ...state,
      paddleX,
      ball: { ...state.ball, x: paddleX },
    }
  }
  return { ...state, paddleX }
}

/** Launches the ball from ready, resumes from pause, and ignores other states. */
export function startBreakout(state: BreakoutState): BreakoutState {
  if (state.status === "ready") {
    return {
      ...state,
      status: "running",
      ball: {
        ...state.ball,
        vx: BALL_SPEED * 0.5,
        vy: -BALL_SPEED * Math.sqrt(0.75),
      },
    }
  }
  if (state.status === "paused") {
    return { ...state, status: "running" }
  }
  return state
}

/** Pauses a running Brick Basher game. */
export function pauseBreakout(state: BreakoutState): BreakoutState {
  return state.status === "running" ? { ...state, status: "paused" } : state
}

function launchLooseBall(state: BreakoutState): BreakoutBall {
  return {
    x: state.paddleX,
    y: BREAKOUT_PADDLE_Y - BREAKOUT_BALL_RADIUS,
    vx: BALL_SPEED * 0.35,
    vy: -BALL_SPEED * Math.sqrt(1 - 0.35 * 0.35),
  }
}

function circleHitsBrick(ball: BreakoutBall, brick: BreakoutBrick) {
  const nearestX = clamp(ball.x, brick.x, brick.x + brick.width)
  const nearestY = clamp(ball.y, brick.y, brick.y + brick.height)
  const dx = ball.x - nearestX
  const dy = ball.y - nearestY
  return dx * dx + dy * dy <= BREAKOUT_BALL_RADIUS * BREAKOUT_BALL_RADIUS
}

/**
 * Advances the ball, paddle collision, bricks, and lives by a clamped timestep.
 * Non-running states are returned unchanged.
 */
export function stepBreakout(
  state: BreakoutState,
  deltaSeconds: number
): BreakoutState {
  if (state.status !== "running") return state
  const dt = clamp(deltaSeconds, 0, MAX_STEP_SECONDS)
  if (dt === 0) return state

  const previous = state.ball
  const ball: BreakoutBall = {
    ...previous,
    x: previous.x + previous.vx * dt,
    y: previous.y + previous.vy * dt,
  }
  const radius = BREAKOUT_BALL_RADIUS

  if (ball.x < radius) {
    ball.x = radius
    ball.vx = Math.abs(ball.vx)
  } else if (ball.x > BREAKOUT_WIDTH - radius) {
    ball.x = BREAKOUT_WIDTH - radius
    ball.vx = -Math.abs(ball.vx)
  }
  if (ball.y < radius) {
    ball.y = radius
    ball.vy = Math.abs(ball.vy)
  }

  const paddleLeft = state.paddleX - BREAKOUT_PADDLE_WIDTH / 2
  const paddleRight = state.paddleX + BREAKOUT_PADDLE_WIDTH / 2
  if (
    ball.vy > 0 &&
    ball.y + radius >= BREAKOUT_PADDLE_Y &&
    ball.y - radius <= BREAKOUT_PADDLE_Y + BREAKOUT_PADDLE_HEIGHT &&
    ball.x >= paddleLeft - radius &&
    ball.x <= paddleRight + radius
  ) {
    ball.y = BREAKOUT_PADDLE_Y - radius
    const offset = clamp(
      (ball.x - state.paddleX) / (BREAKOUT_PADDLE_WIDTH / 2),
      -1,
      1
    )
    const angle = offset * (Math.PI / 3)
    ball.vx = BALL_SPEED * Math.sin(angle)
    ball.vy = -BALL_SPEED * Math.cos(angle)
  }

  const hitIndex = state.bricks.findIndex(
    (brick) => brick.alive && circleHitsBrick(ball, brick)
  )
  let bricks = state.bricks
  let score = state.score
  if (hitIndex !== -1) {
    const hit = state.bricks[hitIndex]
    bricks = state.bricks.map((brick, index) =>
      index === hitIndex ? { ...brick, alive: false } : brick
    )
    score += 10
    const cameFromVertical =
      previous.y + radius <= hit.y || previous.y - radius >= hit.y + hit.height
    if (cameFromVertical) {
      ball.vy = -ball.vy
    } else {
      ball.vx = -ball.vx
    }
    if (bricks.every((brick) => !brick.alive)) {
      return { ...state, ball, bricks, score, status: "won" }
    }
  }

  if (ball.y - radius > BREAKOUT_HEIGHT) {
    const lives = state.lives - 1
    if (lives <= 0) {
      return { ...state, ball, bricks, score, lives, status: "over" }
    }
    const next = { ...state, ball, bricks, score, lives }
    return { ...next, ball: launchLooseBall(next) }
  }

  return { ...state, ball, bricks, score }
}
