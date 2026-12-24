// @vitest-environment jsdom
import { renderHook } from "@testing-library/react"

import { useWindowMotion } from "@/features/window-manager/hooks/use-window-motion"
import type { Rect } from "@/lib/window/window-geometry"

describe("useWindowMotion", () => {
  it("initializes motion values from the window rectangle", () => {
    const win: Rect = { x: 12, y: 34, width: 400, height: 300 }
    const { result } = renderHook(() => useWindowMotion(win))

    expect(result.current.x.get()).toBe(12)
    expect(result.current.y.get()).toBe(34)
    expect(result.current.width.get()).toBe(400)
    expect(result.current.height.get()).toBe(300)
  })

  it("stops only motion values whose rectangle values change", () => {
    const first: Rect = { x: 12, y: 34, width: 400, height: 300 }
    const { result, rerender } = renderHook(({ win }) => useWindowMotion(win), {
      initialProps: { win: first },
    })
    const xStop = vi.spyOn(result.current.x, "stop")
    const yStop = vi.spyOn(result.current.y, "stop")
    const widthStop = vi.spyOn(result.current.width, "stop")
    const heightStop = vi.spyOn(result.current.height, "stop")

    rerender({ win: { ...first, x: 80, width: 520 } })

    expect(result.current.x.get()).toBe(80)
    expect(result.current.y.get()).toBe(34)
    expect(result.current.width.get()).toBe(520)
    expect(result.current.height.get()).toBe(300)
    expect(xStop).toHaveBeenCalledTimes(1)
    expect(widthStop).toHaveBeenCalledTimes(1)
    expect(yStop).not.toHaveBeenCalled()
    expect(heightStop).not.toHaveBeenCalled()

    rerender({ win: { x: 80, y: 120, width: 520, height: 420 } })

    expect(result.current.x.get()).toBe(80)
    expect(result.current.width.get()).toBe(520)
    expect(result.current.y.get()).toBe(120)
    expect(result.current.height.get()).toBe(420)
    expect(xStop).toHaveBeenCalledTimes(1)
    expect(widthStop).toHaveBeenCalledTimes(1)
    expect(yStop).toHaveBeenCalledTimes(1)
    expect(heightStop).toHaveBeenCalledTimes(1)
  })
})
