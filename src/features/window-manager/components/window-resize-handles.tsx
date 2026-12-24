import type { PointerEvent } from "react"

import { RESIZE_HANDLES } from "@/features/window-manager/lib/resize-config"
import type { ResizeDirection } from "@/lib/window/window-geometry"
import { cn } from "@/lib/utils"

/** Invisible edge and corner hit areas that start resize gestures. */
export function WindowResizeHandles({
  onResizeStart,
}: {
  onResizeStart: (
    direction: ResizeDirection
  ) => (event: PointerEvent<HTMLDivElement>) => void
}) {
  return RESIZE_HANDLES.map((handle) => (
    <div
      key={handle.direction}
      aria-hidden="true"
      onPointerDown={onResizeStart(handle.direction)}
      className={cn("absolute touch-none", handle.className)}
    />
  ))
}
