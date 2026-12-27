import {
  CASCADE_OFFSET,
  DEFAULT_HEIGHT,
  DEFAULT_WIDTH,
  MIN_HEIGHT,
  MIN_VISIBLE_WIDTH,
  MIN_WIDTH,
  SNAP_GAP,
  TITLE_BAR_HEIGHT,
  clampMoveRect,
  clampRect,
  detectSnapZone,
  rectsOverlap,
  resizeRect,
  snapRect,
  spawnRect,
  type Bounds,
} from "@/lib/window/window-geometry"

const bounds: Bounds = { left: 0, top: 0, width: 1000, height: 800 }

describe("clampRect", () => {
  it("keeps a valid rect unchanged", () => {
    expect(
      clampRect({ x: 100, y: 100, width: 400, height: 300 }, bounds)
    ).toEqual({ x: 100, y: 100, width: 400, height: 300 })
  })

  it("clamps position inside bounds", () => {
    expect(
      clampRect({ x: -50, y: 900, width: 400, height: 300 }, bounds)
    ).toEqual({ x: 0, y: 500, width: 400, height: 300 })
  })

  it("shrinks windows larger than bounds", () => {
    expect(
      clampRect({ x: 100, y: 100, width: 1200, height: 900 }, bounds)
    ).toEqual({ x: 0, y: 0, width: 1000, height: 800 })
  })

  it("fits into bounds smaller than minimum size", () => {
    const small: Bounds = { left: 0, top: 0, width: 200, height: 100 }
    expect(clampRect({ x: 10, y: 10, width: 320, height: 200 }, small)).toEqual(
      { x: 0, y: 0, width: 200, height: 100 }
    )
  })
})

describe("clampMoveRect", () => {
  const rect = { x: 0, y: 0, width: 400, height: 300 }

  it("allows dragging past edges while keeping the title bar reachable", () => {
    expect(clampMoveRect({ ...rect, x: -5000, y: -100 }, bounds)).toEqual({
      x: MIN_VISIBLE_WIDTH - rect.width,
      y: 0,
      width: rect.width,
      height: rect.height,
    })
    expect(clampMoveRect({ ...rect, x: 5000, y: 5000 }, bounds)).toEqual({
      x: bounds.width - MIN_VISIBLE_WIDTH,
      y: bounds.height - TITLE_BAR_HEIGHT,
      width: rect.width,
      height: rect.height,
    })
  })

  it("contains the whole window above the bottom edge when requested", () => {
    expect(
      clampMoveRect({ ...rect, x: 5000, y: 5000 }, bounds, {
        containBottom: true,
      })
    ).toEqual({
      x: bounds.width - MIN_VISIBLE_WIDTH,
      y: bounds.height - rect.height,
      width: rect.width,
      height: rect.height,
    })
    expect(
      clampMoveRect({ ...rect, y: -100, height: 900 }, bounds, {
        containBottom: true,
      })
    ).toEqual({
      x: 0,
      y: 0,
      width: rect.width,
      height: bounds.height,
    })
  })
})

describe("snapRect", () => {
  it("computes halves, quarters, and maximize rects with a gap", () => {
    const left = snapRect("left", bounds)
    const right = snapRect("right", bounds)
    expect(left).toEqual({ x: 4, y: 4, width: 492, height: 792 })
    expect(right).toEqual({ x: 504, y: 4, width: 492, height: 792 })
    expect(right.x - (left.x + left.width)).toBe(SNAP_GAP)
    expect(snapRect("top-left", bounds)).toEqual({
      x: 4,
      y: 4,
      width: 492,
      height: 392,
    })
    expect(snapRect("bottom-right", bounds)).toEqual({
      x: 504,
      y: 404,
      width: 492,
      height: 392,
    })
    expect(snapRect("maximize", bounds)).toEqual({
      x: 0,
      y: 0,
      width: 1000,
      height: 800,
    })
  })
})

describe("detectSnapZone", () => {
  const offsetBounds: Bounds = { left: 12, top: 12, width: 1000, height: 800 }

  it("detects edges and corners including outside the layer bounds", () => {
    expect(detectSnapZone(12, 412, offsetBounds)).toBe("left")
    expect(detectSnapZone(0, 412, offsetBounds)).toBe("left")
    expect(detectSnapZone(1012, 412, offsetBounds)).toBe("right")
    expect(detectSnapZone(12, 12, offsetBounds)).toBe("top-left")
    expect(detectSnapZone(12, 812, offsetBounds)).toBe("bottom-left")
    expect(detectSnapZone(1012, 12, offsetBounds)).toBe("top-right")
    expect(detectSnapZone(1012, 812, offsetBounds)).toBe("bottom-right")
    expect(detectSnapZone(512, 0, offsetBounds)).toBe("maximize")
    expect(detectSnapZone(512, 812, offsetBounds)).toBeNull()
    expect(detectSnapZone(512, 412, offsetBounds)).toBeNull()
  })
})

describe("resizeRect", () => {
  const start = { x: 100, y: 100, width: 400, height: 300 }

  it("resizes east and south within bounds", () => {
    expect(resizeRect(start, "se", 100, 50, bounds)).toEqual({
      x: 100,
      y: 100,
      width: 500,
      height: 350,
    })
  })

  it("resizes west and north by moving origin", () => {
    expect(resizeRect(start, "nw", -50, -40, bounds)).toEqual({
      x: 50,
      y: 60,
      width: 450,
      height: 340,
    })
  })

  it("enforces minimum size", () => {
    expect(resizeRect(start, "se", -1000, -1000, bounds)).toEqual({
      x: 100,
      y: 100,
      width: MIN_WIDTH,
      height: MIN_HEIGHT,
    })
    expect(resizeRect(start, "nw", 1000, 1000, bounds)).toEqual({
      x: 500 - MIN_WIDTH,
      y: 400 - MIN_HEIGHT,
      width: MIN_WIDTH,
      height: MIN_HEIGHT,
    })
  })

  it("clamps resize to bounds", () => {
    expect(resizeRect(start, "e", 2000, 0, bounds).width).toBe(900)
    expect(resizeRect(start, "s", 0, 2000, bounds).height).toBe(700)
    expect(resizeRect(start, "w", -500, 0, bounds).x).toBe(0)
    expect(resizeRect(start, "n", 0, -500, bounds).y).toBe(0)
  })
})

describe("rectsOverlap", () => {
  it("detects overlap and ignores touching edges", () => {
    expect(
      rectsOverlap(
        { x: 0, y: 0, width: 100, height: 100 },
        { x: 50, y: 50, width: 100, height: 100 }
      )
    ).toBe(true)
    expect(
      rectsOverlap(
        { x: 0, y: 0, width: 100, height: 100 },
        { x: 100, y: 0, width: 100, height: 100 }
      )
    ).toBe(false)
  })
})

describe("spawnRect", () => {
  it("centers the first window and offsets later instances", () => {
    const first = spawnRect(bounds, 0)
    const second = spawnRect(bounds, 1)
    expect(first.width).toBe(DEFAULT_WIDTH)
    expect(first.height).toBe(DEFAULT_HEIGHT)
    expect(first.x).toBe((bounds.width - DEFAULT_WIDTH) / 2)
    expect(second.x).toBe(first.x + CASCADE_OFFSET)
    expect(second.y).toBe(first.y + CASCADE_OFFSET)
  })

  it("stays inside bounds for later instances", () => {
    const rect = spawnRect(bounds, 7)
    expect(rect.x + rect.width).toBeLessThanOrEqual(bounds.width)
    expect(rect.y + rect.height).toBeLessThanOrEqual(bounds.height)
  })
})
