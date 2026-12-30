import {
  BREAKOUT_BALL_RADIUS,
  BREAKOUT_HEIGHT,
  BREAKOUT_PADDLE_Y,
  BREAKOUT_WIDTH,
  createBreakoutState,
  moveBreakoutPaddle,
  pauseBreakout,
  startBreakout,
  stepBreakout,
  type BreakoutState,
} from "@/lib/games/breakout"

function makeState(overrides: Partial<BreakoutState> = {}): BreakoutState {
  return { ...createBreakoutState(), ...overrides }
}

describe("Brick Basher logic", () => {
  it("creates a ready board with three lives and five rows of bricks", () => {
    const state = createBreakoutState()
    expect(state.status).toBe("ready")
    expect(state.lives).toBe(3)
    expect(state.score).toBe(0)
    expect(state.bricks).toHaveLength(50)
    expect(state.bricks.every((brick) => brick.alive)).toBe(true)
    expect(state.ball).toMatchObject({
      x: BREAKOUT_WIDTH / 2,
      y: BREAKOUT_PADDLE_Y - BREAKOUT_BALL_RADIUS,
      vx: 0,
      vy: 0,
    })
  })

  it("moves and clamps the paddle, carrying a served ball while ready", () => {
    const ready = createBreakoutState()
    const left = moveBreakoutPaddle(ready, -100)
    expect(left.paddleX).toBe(38)
    expect(left.ball.x).toBe(38)
    const right = moveBreakoutPaddle(ready, 1000)
    expect(right.paddleX).toBe(BREAKOUT_WIDTH - 38)
    expect(right.ball.x).toBe(runPosition())
    expect(
      moveBreakoutPaddle(makeState({ status: "running" }), 200).ball.x
    ).toBe(BREAKOUT_WIDTH / 2)
  })

  it("starts, pauses, resumes, and ignores invalid state transitions", () => {
    const ready = createBreakoutState()
    const running = startBreakout(ready)
    expect(running.status).toBe("running")
    expect(running.ball.vx).toBeGreaterThan(0)
    expect(running.ball.vy).toBeLessThan(0)

    const paused = pauseBreakout(running)
    expect(paused.status).toBe("paused")
    expect(pauseBreakout(paused).status).toBe("paused")
    expect(startBreakout(paused).status).toBe("running")
    expect(startBreakout(running)).toBe(running)
    expect(startBreakout(makeState({ status: "over" })).status).toBe("over")
  })

  it("returns unchanged state when not running or dt is zero", () => {
    const ready = createBreakoutState()
    expect(stepBreakout(ready, 0.02)).toBe(ready)
    const running = makeState({
      status: "running",
      ball: { x: 100, y: 200, vx: 0, vy: 0 },
    })
    expect(stepBreakout(running, 0)).toBe(running)
  })

  it("bounces the ball off the left, right, and top walls", () => {
    const left = stepBreakout(
      makeState({
        status: "running",
        ball: { x: 3, y: 200, vx: -120, vy: 0 },
      }),
      0.05
    )
    expect(left.ball.x).toBe(BREAKOUT_BALL_RADIUS)
    expect(left.ball.vx).toBeGreaterThan(0)

    const right = stepBreakout(
      makeState({
        status: "running",
        ball: { x: BREAKOUT_WIDTH - 3, y: 200, vx: 120, vy: 0 },
      }),
      0.05
    )
    expect(right.ball.x).toBe(BREAKOUT_WIDTH - BREAKOUT_BALL_RADIUS)
    expect(right.ball.vx).toBeLessThan(0)

    const top = stepBreakout(
      makeState({
        status: "running",
        ball: { x: 240, y: 3, vx: 0, vy: -120 },
      }),
      0.05
    )
    expect(top.ball.y).toBe(BREAKOUT_BALL_RADIUS)
    expect(top.ball.vy).toBeGreaterThan(0)
  })

  it("bounces off the paddle with an angle based on the hit offset", () => {
    const direct = makeState({
      status: "running",
      paddleX: 240,
      ball: { x: 240, y: 290, vx: 0, vy: 200 },
    })
    const bounced = stepBreakout(direct, 0.05)
    expect(bounced.ball.y).toBe(BREAKOUT_PADDLE_Y - BREAKOUT_BALL_RADIUS)
    expect(bounced.ball.vy).toBeLessThan(0)
    expect(bounced.ball.vx).toBeCloseTo(0)

    const edge = makeState({
      status: "running",
      paddleX: 240,
      ball: { x: 275, y: 290, vx: 0, vy: 200 },
    })
    const angled = stepBreakout(edge, 0.05)
    expect(angled.ball.vx).toBeGreaterThan(0)
    expect(angled.ball.vy).toBeLessThan(0)
  })

  it("breaks bricks vertically and horizontally, scoring and flipping velocity", () => {
    const state = createBreakoutState()
    const brick = state.bricks[0]
    const vertical = stepBreakout(
      makeState({
        status: "running",
        ball: {
          x: brick.x + brick.width / 2,
          y: brick.y + brick.height + BREAKOUT_BALL_RADIUS + 4,
          vx: 0,
          vy: -200,
        },
      }),
      0.05
    )
    expect(vertical.score).toBe(10)
    expect(vertical.bricks[0].alive).toBe(false)
    expect(vertical.ball.vy).toBeGreaterThan(0)

    const horizontal = stepBreakout(
      makeState({
        status: "running",
        ball: {
          x: brick.x - BREAKOUT_BALL_RADIUS - 4,
          y: brick.y + brick.height / 2,
          vx: 200,
          vy: 0,
        },
      }),
      0.05
    )
    expect(horizontal.score).toBe(10)
    expect(horizontal.bricks[0].alive).toBe(false)
    expect(horizontal.ball.vx).toBeLessThan(0)
  })

  it("wins when the last brick is broken", () => {
    const base = createBreakoutState()
    const brick = base.bricks[0]
    const state = makeState({
      status: "running",
      bricks: base.bricks.map((item, index) => ({
        ...item,
        alive: index === 0,
      })),
      ball: {
        x: brick.x + brick.width / 2,
        y: brick.y + brick.height + BREAKOUT_BALL_RADIUS + 4,
        vx: 0,
        vy: -200,
      },
    })
    const won = stepBreakout(state, 0.05)
    expect(won.status).toBe("won")
    expect(won.bricks.every((item) => !item.alive)).toBe(true)
  })

  it("loses a life and relaunches, then ends after the final life", () => {
    const falling = makeState({
      status: "running",
      lives: 2,
      ball: { x: 240, y: BREAKOUT_HEIGHT + 16, vx: 0, vy: 200 },
    })
    const relaunched = stepBreakout(falling, 0.05)
    expect(relaunched.lives).toBe(1)
    expect(relaunched.status).toBe("running")
    expect(relaunched.ball.y).toBe(BREAKOUT_PADDLE_Y - BREAKOUT_BALL_RADIUS)
    expect(relaunched.ball.vy).toBeLessThan(0)

    const lastLife = stepBreakout({ ...falling, lives: 1 }, 0.05)
    expect(lastLife.lives).toBe(0)
    expect(lastLife.status).toBe("over")
  })
})

function runPosition() {
  return BREAKOUT_WIDTH - 38
}
