import type { ResizeDirection } from "@/lib/window/window-geometry"

/** CSS cursor for each resize edge/corner. */
export const RESIZE_CURSORS: Record<ResizeDirection, string> = {
  n: "ns-resize",
  s: "ns-resize",
  e: "ew-resize",
  w: "ew-resize",
  ne: "nesw-resize",
  sw: "nesw-resize",
  nw: "nwse-resize",
  se: "nwse-resize",
}

/** Hit-area layout for the eight resize handles around a window. */
export const RESIZE_HANDLES: {
  direction: ResizeDirection
  className: string
}[] = [
  {
    direction: "n",
    className: "inset-x-2 top-0 z-10 h-1.5 cursor-ns-resize",
  },
  {
    direction: "s",
    className: "inset-x-2 bottom-0 z-10 h-1.5 cursor-ns-resize",
  },
  {
    direction: "w",
    className: "inset-y-2 left-0 z-10 w-1.5 cursor-ew-resize",
  },
  {
    direction: "e",
    className: "inset-y-2 right-0 z-10 w-1.5 cursor-ew-resize",
  },
  {
    direction: "nw",
    className: "top-0 left-0 z-20 size-2.5 cursor-nwse-resize",
  },
  {
    direction: "ne",
    className: "top-0 right-0 z-20 size-2.5 cursor-nesw-resize",
  },
  {
    direction: "sw",
    className: "bottom-0 left-0 z-20 size-2.5 cursor-nesw-resize",
  },
  {
    direction: "se",
    className: "right-0 bottom-0 z-20 size-2.5 cursor-nwse-resize",
  },
]
