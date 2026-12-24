import * as React from "react"
import { useMotionValue, type MotionValue } from "motion/react"

import type { Rect } from "@/lib/window/window-geometry"

export type WindowMotion = {
  x: MotionValue<number>
  y: MotionValue<number>
  width: MotionValue<number>
  height: MotionValue<number>
}

export function useWindowMotion(win: Rect): WindowMotion {
  const x = useMotionValue(win.x)
  const y = useMotionValue(win.y)
  const width = useMotionValue(win.width)
  const height = useMotionValue(win.height)

  // Stop drag inertia animations so programmatic moves (maximize, clamp) stick.
  React.useEffect(() => {
    if (x.get() !== win.x) {
      x.stop()
      x.set(win.x)
    }
    if (y.get() !== win.y) {
      y.stop()
      y.set(win.y)
    }
    if (width.get() !== win.width) {
      width.stop()
      width.set(win.width)
    }
    if (height.get() !== win.height) {
      height.stop()
      height.set(win.height)
    }
  }, [win.x, win.y, win.width, win.height, x, y, width, height])

  return { x, y, width, height }
}
