import {
  createFlappyState,
  FLAPPY_BIRD_RADIUS,
  FLAPPY_HEIGHT,
  FLAPPY_PIPE_GAP,
  FLAPPY_PIPE_SPACING,
  FLAPPY_PIPE_WIDTH,
  FLAPPY_WIDTH,
  flapFlappy,
  startFlappy,
  stepFlappy,
  togglePauseFlappy,
  type FlappyState,
} from "@/lib/games/flappy"

function makeRunning(overrides: Partial<FlappyState> = {}): FlappyState {
  return {
    ...createFlappyState(),
    status: "running",
    velocity: 0,
    pipes: [
      { id: 1, x: 200, gapTop: 100, passed: false },
      { id: 2, x: 200 + FLAPPY_PIPE_SPACING, gapTop: 100, passed: false },
    ],
    nextPipeId: 3,
    ...overrides,
  }
}

describe("Sky Hopper logic", () => {
  it("starts ready, launches two pipes, and resumes from pause", () => {
    const ready = createFlappyState()
    expect(ready.status).toBe("ready")
    expect(ready.birdY).toBe(FLAPPY_HEIGHT / 2)
    expect(ready.pipes).toEqual([])

    const running = startFlappy(ready, () => 0.5)
    expect(running.status).toBe("running")
    expect(running.pipes).toHaveLength(2)
    expect(running.pipes[0].x).toBe(FLAPPY_WIDTH)
    expect(running.pipes[1].x).toBe(FLAPPY_WIDTH + FLAPPY_PIPE_SPACING)
    expect(running.nextPipeId).toBe(3)
    expect(running.velocity).toBeLessThan(0)

    const paused = togglePauseFlappy(running)
    expect(paused.status).toBe("paused")
    expect(togglePauseFlappy(paused).status).toBe("running")
    expect(togglePauseFlappy(ready)).toBe(ready)
    expect(startFlappy(running)).toBe(running)
    expect(startFlappy(paused)).toBe(paused)
    expect(startFlappy(ready, () => 0).pipes[0].gapTop).toBe(48)
  })

  it("flaps only while running and ignores non-running updates", () => {
    const ready = createFlappyState()
    expect(flapFlappy(ready)).toBe(ready)
    const running = makeRunning({ velocity: 120 })
    expect(flapFlappy(running).velocity).toBeLessThan(0)
    expect(stepFlappy(ready, 0.02)).toBe(ready)
    expect(stepFlappy(running, 0)).toBe(running)
    expect(stepFlappy(running, -1)).toBe(running)
  })

  it("applies gravity, moves pipes, and scores passed pipes", () => {
    const running = makeRunning({
      birdY: 160,
      velocity: 0,
      pipes: [{ id: 1, x: 20, gapTop: 100, passed: false }],
    })
    const stepped = stepFlappy(running, 0.02)
    expect(stepped.birdY).toBeGreaterThan(160)
    expect(stepped.velocity).toBeGreaterThan(0)
    expect(stepped.score).toBe(1)
    expect(stepped.pipes[0].passed).toBe(true)

    const passedAgain = stepFlappy(stepped, 0.02)
    expect(passedAgain.score).toBe(1)
  })

  it("spawns a pipe when the last pipe reaches the right edge and drops old ones", () => {
    const running = makeRunning({
      birdY: 160,
      pipes: [
        { id: 1, x: -FLAPPY_PIPE_WIDTH - 20, gapTop: 100, passed: true },
        { id: 2, x: FLAPPY_WIDTH, gapTop: 100, passed: false },
      ],
    })
    const stepped = stepFlappy(running, 0.02, () => 0)
    expect(stepped.pipes.some((pipe) => pipe.id === 1)).toBe(false)
    expect(stepped.pipes.some((pipe) => pipe.id === 3)).toBe(true)
    expect(stepped.nextPipeId).toBe(4)

    const empty = makeRunning({ birdY: 160, pipes: [], nextPipeId: 5 })
    const spawned = stepFlappy(empty, 0.02, () => 0)
    expect(spawned.pipes).toHaveLength(1)
    expect(spawned.pipes[0].x).toBe(FLAPPY_WIDTH + FLAPPY_PIPE_SPACING)
    expect(spawned.nextPipeId).toBe(6)
  })

  it("ends the run on ceiling, floor, and pipe collisions", () => {
    const ceiling = stepFlappy(
      makeRunning({ birdY: FLAPPY_BIRD_RADIUS, velocity: -600, pipes: [] }),
      0.02
    )
    expect(ceiling.status).toBe("over")

    const floor = stepFlappy(
      makeRunning({
        birdY: FLAPPY_HEIGHT - FLAPPY_BIRD_RADIUS,
        velocity: 600,
        pipes: [],
      }),
      0.02
    )
    expect(floor.status).toBe("over")

    const upperPipe = stepFlappy(
      makeRunning({
        birdY: 80,
        velocity: 0,
        pipes: [{ id: 1, x: 60, gapTop: 100, passed: false }],
      }),
      0.016
    )
    expect(upperPipe.status).toBe("over")

    const lowerPipe = stepFlappy(
      makeRunning({
        birdY: 100 + FLAPPY_PIPE_GAP + 20,
        velocity: 0,
        pipes: [{ id: 1, x: 60, gapTop: 100, passed: false }],
      }),
      0.016
    )
    expect(lowerPipe.status).toBe("over")

    const safe = stepFlappy(
      makeRunning({
        birdY: 160,
        velocity: 0,
        pipes: [{ id: 1, x: 60, gapTop: 100, passed: false }],
      }),
      0.016
    )
    expect(safe.status).toBe("running")
  })
})
