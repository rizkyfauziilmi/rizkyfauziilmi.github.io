import {
  MIN_HEIGHT,
  MIN_WIDTH,
  SNAP_GAP,
  type Rect,
  type ResizeDirection,
} from "@/lib/window/window-geometry"

export type LayoutWindow = Rect & {
  id: string
  snapped: string | null
  minimized: boolean
}

export type SnappedResizeResult = {
  rect: Rect
  updates: Record<string, Rect>
}

/**
 * Mirrors a snapped window's resize onto neighboring snapped windows.
 * "Across" neighbors share the dragged edge across the snap gap; "aligned"
 * neighbors sit on the same boundary and follow it when an across neighbor
 * exists. Returns the clamped target rectangle plus neighbor updates.
 */
export function resizeSnappedWindows(
  target: LayoutWindow,
  next: Rect,
  direction: ResizeDirection,
  windows: Record<string, LayoutWindow>
): SnappedResizeResult {
  const oldLeft = target.x
  const oldRight = target.x + target.width
  const oldTop = target.y
  const oldBottom = target.y + target.height
  const others = Object.entries(windows).filter(
    ([otherId, win]) =>
      otherId !== target.id && win.snapped !== null && !win.minimized
  )
  const near = (a: number, b: number) => Math.abs(a - b) < 1

  // Across: neighbor sharing the dragged edge across the gap.
  // Aligned: window on the same boundary line, which moves with the
  // boundary when that boundary has a neighbor across the gap.
  const rightAcross = direction.includes("e")
    ? others.filter(([, win]) => near(win.x, oldRight + SNAP_GAP))
    : []
  const rightAligned =
    rightAcross.length > 0
      ? others.filter(([, win]) => near(win.x + win.width, oldRight))
      : []
  const leftAcross = direction.includes("w")
    ? others.filter(([, win]) => near(win.x + win.width, oldLeft - SNAP_GAP))
    : []
  const leftAligned =
    leftAcross.length > 0
      ? others.filter(([, win]) => near(win.x, oldLeft))
      : []
  const belowAcross = direction.includes("s")
    ? others.filter(([, win]) => near(win.y, oldBottom + SNAP_GAP))
    : []
  const belowAligned =
    belowAcross.length > 0
      ? others.filter(([, win]) => near(win.y + win.height, oldBottom))
      : []
  const aboveAcross = direction.includes("n")
    ? others.filter(([, win]) => near(win.y + win.height, oldTop - SNAP_GAP))
    : []
  const aboveAligned =
    aboveAcross.length > 0
      ? others.filter(([, win]) => near(win.y, oldTop))
      : []

  const minWidthDelta = (wins: [string, LayoutWindow][]) =>
    Math.min(...wins.map(([, win]) => Math.max(0, win.width - MIN_WIDTH)))
  const minHeightDelta = (wins: [string, LayoutWindow][]) =>
    Math.min(...wins.map(([, win]) => Math.max(0, win.height - MIN_HEIGHT)))

  const deltas = { e: 0, w: 0, s: 0, n: 0 }
  if (direction.includes("e")) {
    let delta = next.x + next.width - oldRight
    if (delta > 0 && rightAcross.length > 0) {
      delta = Math.min(delta, minWidthDelta(rightAcross))
    } else if (delta < 0 && rightAligned.length > 0) {
      delta = Math.max(delta, -minWidthDelta(rightAligned))
    }
    if (delta !== next.x + next.width - oldRight) {
      next = {
        ...next,
        width: Math.max(0, oldRight + delta - next.x),
      }
    }
    deltas.e = delta
  }
  if (direction.includes("w")) {
    let delta = next.x - oldLeft
    if (delta < 0 && leftAcross.length > 0) {
      delta = Math.max(delta, -minWidthDelta(leftAcross))
    } else if (delta > 0 && leftAligned.length > 0) {
      delta = Math.min(delta, minWidthDelta(leftAligned))
    }
    if (delta !== next.x - oldLeft) {
      const newX = oldLeft + delta
      next = { ...next, x: newX, width: Math.max(0, oldRight - newX) }
    }
    deltas.w = delta
  }
  if (direction.includes("s")) {
    let delta = next.y + next.height - oldBottom
    if (delta > 0 && belowAcross.length > 0) {
      delta = Math.min(delta, minHeightDelta(belowAcross))
    } else if (delta < 0 && belowAligned.length > 0) {
      delta = Math.max(delta, -minHeightDelta(belowAligned))
    }
    if (delta !== next.y + next.height - oldBottom) {
      next = {
        ...next,
        height: Math.max(0, oldBottom + delta - next.y),
      }
    }
    deltas.s = delta
  }
  if (direction.includes("n")) {
    let delta = next.y - oldTop
    if (delta < 0 && aboveAcross.length > 0) {
      delta = Math.max(delta, -minHeightDelta(aboveAcross))
    } else if (delta > 0 && aboveAligned.length > 0) {
      delta = Math.min(delta, minHeightDelta(aboveAligned))
    }
    if (delta !== next.y - oldTop) {
      const newY = oldTop + delta
      next = { ...next, y: newY, height: Math.max(0, oldBottom - newY) }
    }
    deltas.n = delta
  }

  const updates: Record<string, Rect> = {}
  const update = (win: LayoutWindow, rect: Rect) => {
    updates[win.id] = rect
  }
  if (deltas.e !== 0) {
    for (const [, win] of rightAcross) {
      update(win, {
        x: win.x + deltas.e,
        y: win.y,
        width: win.width - deltas.e,
        height: win.height,
      })
    }
    for (const [, win] of rightAligned) {
      update(win, {
        x: win.x,
        y: win.y,
        width: win.width + deltas.e,
        height: win.height,
      })
    }
  }
  if (deltas.w !== 0) {
    for (const [, win] of leftAcross) {
      update(win, {
        x: win.x,
        y: win.y,
        width: win.width + deltas.w,
        height: win.height,
      })
    }
    for (const [, win] of leftAligned) {
      update(win, {
        x: win.x + deltas.w,
        y: win.y,
        width: win.width - deltas.w,
        height: win.height,
      })
    }
  }
  if (deltas.s !== 0) {
    for (const [, win] of belowAcross) {
      update(win, {
        x: win.x,
        y: win.y + deltas.s,
        width: win.width,
        height: win.height - deltas.s,
      })
    }
    for (const [, win] of belowAligned) {
      update(win, {
        x: win.x,
        y: win.y,
        width: win.width,
        height: win.height + deltas.s,
      })
    }
  }
  if (deltas.n !== 0) {
    for (const [, win] of aboveAcross) {
      update(win, {
        x: win.x,
        y: win.y,
        width: win.width,
        height: win.height + deltas.n,
      })
    }
    for (const [, win] of aboveAligned) {
      update(win, {
        x: win.x,
        y: win.y + deltas.n,
        width: win.width,
        height: win.height - deltas.n,
      })
    }
  }

  return { rect: next, updates }
}
