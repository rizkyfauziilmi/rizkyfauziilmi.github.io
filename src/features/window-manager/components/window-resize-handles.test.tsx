// @vitest-environment jsdom
import { fireEvent, render } from "@testing-library/react"

import { WindowResizeHandles } from "@/features/window-manager/components/window-resize-handles"
import { RESIZE_HANDLES } from "@/features/window-manager/lib/resize-config"

describe("WindowResizeHandles", () => {
  it("renders all eight resize handles and wires their directions", () => {
    const handlers = Object.fromEntries(
      RESIZE_HANDLES.map((handle) => [handle.direction, vi.fn()])
    )
    const onResizeStart = vi.fn(
      (direction: (typeof RESIZE_HANDLES)[number]["direction"]) =>
        handlers[direction]
    )
    const { container } = render(
      <WindowResizeHandles onResizeStart={onResizeStart} />
    )
    const handles = container.querySelectorAll('div[aria-hidden="true"]')

    expect(handles).toHaveLength(8)
    handles.forEach((handle, index) => {
      const direction = RESIZE_HANDLES[index].direction
      fireEvent.pointerDown(handle)
      expect(onResizeStart).toHaveBeenNthCalledWith(index + 1, direction)
      expect(handlers[direction]).toHaveBeenCalledTimes(1)
    })
  })
})
