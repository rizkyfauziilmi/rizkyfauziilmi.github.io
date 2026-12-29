/** Logical width for Sky Hopper. */
export const FLAPPY_WIDTH = 360
/** Logical height for Sky Hopper. */
export const FLAPPY_HEIGHT = 480
/** Pipe width in board units. */
export const FLAPPY_PIPE_WIDTH = 58
/** Vertical opening between pipe pairs in board units. */
export const FLAPPY_PIPE_GAP = 132
/** Horizontal spacing between pipes in board units. */
export const FLAPPY_PIPE_SPACING = 190
/** Bird horizontal position in board units. */
export const FLAPPY_BIRD_X = 96
/** Bird collision radius in board units. */
export const FLAPPY_BIRD_RADIUS = 13

const GRAVITY = 1300
const FLAP_VELOCITY = -360
const PIPE_SPEED = 140
const MAX_STEP_SECONDS = 1 / 30
const GAP_TOP_MIN = 48
const GAP_TOP_MAX = FLAPPY_HEIGHT - FLAPPY_PIPE_GAP - 72

export type FlappyStatus = "ready" | "running" | "paused" | "over"

export type FlappyPipe = {
  id: number
  x: number
  gapTop: number
  passed: boolean
}

export type FlappyState = {
  status: FlappyStatus
  birdY: number
  velocity: number
  pipes: FlappyPipe[]
  score: number
  nextPipeId: number
}

function createGapTop(random: () => number) {
  return Math.round(GAP_TOP_MIN + random() * (GAP_TOP_MAX - GAP_TOP_MIN))
}

function createPipe(
  state: FlappyState,
  x: number,
  random: () => number
): FlappyPipe {
  return {
    id: state.nextPipeId,
    x,
    gapTop: createGapTop(random),
    passed: false,
  }
}

/** Creates a ready Sky Hopper session. */
export function createFlappyState(): FlappyState {
  return {
    status: "ready",
    birdY: FLAPPY_HEIGHT / 2,
    velocity: 0,
    pipes: [],
    score: 0,
    nextPipeId: 1,
  }
}

/** Starts a ready run with two pipes and ignores other states. */
export function startFlappy(
  state: FlappyState,
  random: () => number = Math.random
): FlappyState {
  if (state.status !== "ready") return state
  const starting: FlappyState = {
    ...state,
    status: "running",
    velocity: FLAP_VELOCITY,
    nextPipeId: 1,
  }
  return {
    ...starting,
    pipes: [
      createPipe(starting, FLAPPY_WIDTH, random),
      createPipe(
        { ...starting, nextPipeId: 2 },
        FLAPPY_WIDTH + FLAPPY_PIPE_SPACING,
        random
      ),
    ],
    nextPipeId: 3,
  }
}

/** Flaps upward while a run is active. */
export function flapFlappy(state: FlappyState): FlappyState {
  return state.status === "running"
    ? { ...state, velocity: FLAP_VELOCITY }
    : state
}

/** Toggles pause for an in-progress Sky Hopper run. */
export function togglePauseFlappy(state: FlappyState): FlappyState {
  if (state.status === "running") return { ...state, status: "paused" }
  if (state.status === "paused") return { ...state, status: "running" }
  return state
}

/**
 * Advances gravity, pipes, scoring, spawning, and collisions by a clamped
 * timestep. Non-running states are returned unchanged.
 */
export function stepFlappy(
  state: FlappyState,
  deltaSeconds: number,
  random: () => number = Math.random
): FlappyState {
  if (state.status !== "running") return state
  const dt = Math.min(Math.max(deltaSeconds, 0), MAX_STEP_SECONDS)
  if (dt === 0) return state

  const velocity = state.velocity + GRAVITY * dt
  const birdY = state.birdY + velocity * dt
  let score = state.score
  let pipes = state.pipes
    .map((pipe) => {
      const x = pipe.x - PIPE_SPEED * dt
      if (!pipe.passed && x + FLAPPY_PIPE_WIDTH < FLAPPY_BIRD_X) {
        score += 1
        return { ...pipe, x, passed: true }
      }
      return { ...pipe, x }
    })
    .filter((pipe) => pipe.x + FLAPPY_PIPE_WIDTH > -10)

  const last = pipes[pipes.length - 1]
  if (!last || last.x <= FLAPPY_WIDTH) {
    const next = createPipe(
      { ...state, nextPipeId: state.nextPipeId },
      (last?.x ?? FLAPPY_WIDTH) + FLAPPY_PIPE_SPACING,
      random
    )
    pipes = [...pipes, next]
    state = { ...state, nextPipeId: state.nextPipeId + 1 }
  }

  if (
    birdY - FLAPPY_BIRD_RADIUS <= 0 ||
    birdY + FLAPPY_BIRD_RADIUS >= FLAPPY_HEIGHT
  ) {
    return { ...state, velocity, birdY, pipes, score, status: "over" }
  }

  const clipped = pipes.some(
    (pipe) =>
      FLAPPY_BIRD_X + FLAPPY_BIRD_RADIUS > pipe.x &&
      FLAPPY_BIRD_X - FLAPPY_BIRD_RADIUS < pipe.x + FLAPPY_PIPE_WIDTH &&
      (birdY - FLAPPY_BIRD_RADIUS < pipe.gapTop ||
        birdY + FLAPPY_BIRD_RADIUS > pipe.gapTop + FLAPPY_PIPE_GAP)
  )
  if (clipped) {
    return { ...state, velocity, birdY, pipes, score, status: "over" }
  }

  return { ...state, velocity, birdY, pipes, score }
}
