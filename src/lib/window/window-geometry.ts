export const MIN_WIDTH = 320
export const MIN_HEIGHT = 200
export const DEFAULT_WIDTH = 720
export const DEFAULT_HEIGHT = 480
export const CASCADE_OFFSET = 24
export const CASCADE_STEPS = 8
export const TITLE_BAR_HEIGHT = 40
export const MIN_VISIBLE_WIDTH = 80
export const SNAP_EDGE_THRESHOLD = 8
export const SNAP_CORNER_RATIO = 0.25
export const SNAP_GAP = 8

export type SnapZone =
  "left" | "right" | "top-left" | "top-right" | "bottom-left" | "bottom-right"

export type SnapTarget = SnapZone | "maximize"

export type Rect = {
  x: number
  y: number
  width: number
  height: number
}

export type Bounds = {
  left: number
  top: number
  width: number
  height: number
}

export type ResizeDirection = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw"

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

/** Keeps a window fully inside the desktop and enforces minimum dimensions. */
export function clampRect(rect: Rect, bounds: Bounds): Rect {
  const maxWidth = Math.max(0, bounds.width)
  const maxHeight = Math.max(0, bounds.height)
  const width = clamp(
    rect.width,
    Math.min(MIN_WIDTH, maxWidth),
    Math.max(Math.min(MIN_WIDTH, maxWidth), maxWidth)
  )
  const height = clamp(
    rect.height,
    Math.min(MIN_HEIGHT, maxHeight),
    Math.max(Math.min(MIN_HEIGHT, maxHeight), maxHeight)
  )
  return {
    x: clamp(rect.x, 0, Math.max(0, maxWidth - width)),
    y: clamp(rect.y, 0, Math.max(0, maxHeight - height)),
    width,
    height,
  }
}

export type ClampMoveOptions = {
  /**
   * Keep the whole window above the bottom edge instead of allowing the body
   * to overhang it. Used when the dock reserves space in the desktop layout.
   */
  containBottom?: boolean
}

/**
 * Clamps a dragged window while allowing part of it to leave the desktop.
 * At least a strip of the title bar stays visible so it can be grabbed again.
 * With `containBottom`, the window is capped and positioned so it never
 * extends below the desktop work area.
 */
export function clampMoveRect(
  rect: Rect,
  bounds: Bounds,
  options: ClampMoveOptions = {}
): Rect {
  const maxWidth = Math.max(0, bounds.width)
  const maxHeight = Math.max(0, bounds.height)
  const visibleX = Math.min(MIN_VISIBLE_WIDTH, rect.width, maxWidth)
  const visibleY = Math.min(TITLE_BAR_HEIGHT, rect.height, maxHeight)
  const height = options.containBottom
    ? Math.min(rect.height, maxHeight)
    : rect.height
  return {
    ...rect,
    height,
    x: clamp(
      rect.x,
      visibleX - rect.width,
      Math.max(visibleX - rect.width, bounds.width - visibleX)
    ),
    y: clamp(
      rect.y,
      0,
      options.containBottom
        ? Math.max(0, maxHeight - height)
        : Math.max(0, maxHeight - visibleY)
    ),
  }
}

/**
 * Computes the target rectangle for a half, quarter, or full-screen snap.
 * Snapped windows keep a small gap around the desktop edges.
 */
export function snapRect(target: SnapTarget, bounds: Bounds): Rect {
  const halfWidth = bounds.width / 2
  const halfHeight = bounds.height / 2
  let rect: Rect
  switch (target) {
    case "left":
      rect = { x: 0, y: 0, width: halfWidth, height: bounds.height }
      break
    case "right":
      rect = {
        x: halfWidth,
        y: 0,
        width: bounds.width - halfWidth,
        height: bounds.height,
      }
      break
    case "top-left":
      rect = { x: 0, y: 0, width: halfWidth, height: halfHeight }
      break
    case "top-right":
      rect = {
        x: halfWidth,
        y: 0,
        width: bounds.width - halfWidth,
        height: halfHeight,
      }
      break
    case "bottom-left":
      rect = {
        x: 0,
        y: halfHeight,
        width: halfWidth,
        height: bounds.height - halfHeight,
      }
      break
    case "bottom-right":
      rect = {
        x: halfWidth,
        y: halfHeight,
        width: bounds.width - halfWidth,
        height: bounds.height - halfHeight,
      }
      break
    case "maximize":
      return { x: 0, y: 0, width: bounds.width, height: bounds.height }
  }
  const inset = SNAP_GAP / 2
  return {
    x: rect.x + inset,
    y: rect.y + inset,
    width: Math.max(0, rect.width - SNAP_GAP),
    height: Math.max(0, rect.height - SNAP_GAP),
  }
}

/** Maps a pointer position to an edge/corner snap target, or `null` when away from edges. */
export function detectSnapZone(
  clientX: number,
  clientY: number,
  bounds: Bounds
): SnapTarget | null {
  const relX = clientX - bounds.left
  const relY = clientY - bounds.top
  // Near a side edge, top/bottom corner bands snap to quarters; band size is
  // a fraction of the smaller desktop dimension.
  const nearLeft = relX <= SNAP_EDGE_THRESHOLD
  const nearRight = relX >= bounds.width - SNAP_EDGE_THRESHOLD
  const nearTop = relY <= SNAP_EDGE_THRESHOLD
  const corner = Math.min(bounds.width, bounds.height) * SNAP_CORNER_RATIO
  const topCorner = relY <= corner
  const bottomCorner = relY >= bounds.height - corner

  if (nearLeft) {
    return topCorner ? "top-left" : bottomCorner ? "bottom-left" : "left"
  }
  if (nearRight) {
    return topCorner ? "top-right" : bottomCorner ? "bottom-right" : "right"
  }
  if (nearTop) return "maximize"
  return null
}

/**
 * Applies a pointer delta to the dragged resize edges.
 * The opposite edges stay fixed and the result stays within desktop bounds.
 */
export function resizeRect(
  start: Rect,
  direction: ResizeDirection,
  dx: number,
  dy: number,
  bounds: Bounds
): Rect {
  const minWidth = Math.min(MIN_WIDTH, bounds.width)
  const minHeight = Math.min(MIN_HEIGHT, bounds.height)
  const rightEdge = start.x + start.width
  const bottomEdge = start.y + start.height
  let left = start.x
  let top = start.y
  let right = rightEdge
  let bottom = bottomEdge

  if (direction.includes("w")) {
    left = clamp(start.x + dx, 0, Math.max(0, rightEdge - minWidth))
  } else if (direction.includes("e")) {
    right = clamp(
      rightEdge + dx,
      Math.min(start.x + minWidth, bounds.width),
      bounds.width
    )
  }

  if (direction.includes("n")) {
    top = clamp(start.y + dy, 0, Math.max(0, bottomEdge - minHeight))
  } else if (direction.includes("s")) {
    bottom = clamp(
      bottomEdge + dy,
      Math.min(start.y + minHeight, bounds.height),
      bounds.height
    )
  }

  return { x: left, y: top, width: right - left, height: bottom - top }
}

/** Reports whether two rectangles share any interior area (touching edges do not count). */
export function rectsOverlap(a: Rect, b: Rect) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  )
}

/** Centers a new window with a cascading offset that wraps after several windows. */
export function spawnRect(bounds: Bounds, index: number): Rect {
  const width = Math.min(DEFAULT_WIDTH, Math.max(1, bounds.width))
  const height = Math.min(DEFAULT_HEIGHT, Math.max(1, bounds.height))
  const offset = (index % CASCADE_STEPS) * CASCADE_OFFSET
  return clampRect(
    {
      x: (bounds.width - width) / 2 + offset,
      y: (bounds.height - height) / 2 + offset,
      width,
      height,
    },
    bounds
  )
}
