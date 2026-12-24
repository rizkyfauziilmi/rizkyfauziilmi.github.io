import {
  resizeSnappedWindows,
  type LayoutWindow,
} from "@/lib/window/window-layout"

function layoutWindow(
  id: string,
  rect: { x: number; y: number; width: number; height: number },
  overrides: Partial<LayoutWindow> = {}
): LayoutWindow {
  return {
    id,
    ...rect,
    snapped: "left",
    minimized: false,
    ...overrides,
  }
}

describe("resizeSnappedWindows", () => {
  it("resizes east neighbors across the gap and aligned neighbors on the edge", () => {
    const target = layoutWindow("target", {
      x: 4,
      y: 4,
      width: 632,
      height: 712,
    })
    const across = layoutWindow(
      "across",
      { x: 644, y: 4, width: 400, height: 712 },
      { snapped: "right" }
    )
    const aligned = layoutWindow(
      "aligned",
      { x: 4, y: 364, width: 632, height: 352 },
      { snapped: "bottom-left" }
    )
    const ignoredMinimized = layoutWindow(
      "minimized",
      { x: 644, y: 4, width: 500, height: 712 },
      { minimized: true }
    )
    const ignoredUnsnapped = layoutWindow(
      "unsnapped",
      { x: 4, y: 364, width: 500, height: 352 },
      { snapped: null }
    )

    const clamped = resizeSnappedWindows(
      target,
      { x: 4, y: 4, width: 732, height: 712 },
      "e",
      {
        [target.id]: target,
        [across.id]: across,
        [aligned.id]: aligned,
        [ignoredMinimized.id]: ignoredMinimized,
        [ignoredUnsnapped.id]: ignoredUnsnapped,
      }
    )

    expect(clamped.rect).toEqual({
      x: 4,
      y: 4,
      width: 712,
      height: 712,
    })
    expect(clamped.updates).toEqual({
      across: { x: 724, y: 4, width: 320, height: 712 },
      aligned: { x: 4, y: 364, width: 712, height: 352 },
    })
  })

  it("resizes west across and aligned neighbors with width limits", () => {
    const target = layoutWindow(
      "target",
      { x: 644, y: 4, width: 632, height: 712 },
      { snapped: "right" }
    )
    const across = layoutWindow("across", {
      x: 4,
      y: 4,
      width: 632,
      height: 712,
    })
    const aligned = layoutWindow(
      "aligned",
      { x: 644, y: 364, width: 632, height: 352 },
      { snapped: "bottom-right" }
    )

    const acrossResult = resizeSnappedWindows(
      target,
      { x: 244, y: 4, width: 1032, height: 712 },
      "w",
      { [target.id]: target, [across.id]: across }
    )
    expect(acrossResult.rect).toEqual({
      x: 332,
      y: 4,
      width: 944,
      height: 712,
    })
    expect(acrossResult.updates.across).toEqual({
      x: 4,
      y: 4,
      width: 320,
      height: 712,
    })

    const alignedResult = resizeSnappedWindows(
      target,
      { x: 1044, y: 4, width: 232, height: 712 },
      "w",
      { [target.id]: target, [across.id]: across, [aligned.id]: aligned }
    )
    expect(alignedResult.rect).toEqual({
      x: 956,
      y: 4,
      width: 320,
      height: 712,
    })
    expect(alignedResult.updates).toEqual({
      across: { x: 4, y: 4, width: 944, height: 712 },
      aligned: { x: 956, y: 364, width: 320, height: 352 },
    })
  })

  it("limits negative east deltas using right-aligned neighbors", () => {
    const target = layoutWindow("target", {
      x: 4,
      y: 4,
      width: 632,
      height: 712,
    })
    const across = layoutWindow(
      "across",
      { x: 644, y: 4, width: 400, height: 712 },
      { snapped: "right" }
    )
    const aligned = layoutWindow(
      "aligned",
      { x: 4, y: 364, width: 632, height: 352 },
      { snapped: "bottom-left" }
    )

    const result = resizeSnappedWindows(
      target,
      { x: 4, y: 4, width: 100, height: 712 },
      "e",
      {
        [target.id]: target,
        [across.id]: across,
        [aligned.id]: aligned,
      }
    )

    expect(result.rect).toEqual({
      x: 4,
      y: 4,
      width: 320,
      height: 712,
    })
    expect(result.updates).toEqual({
      across: { x: 332, y: 4, width: 712, height: 712 },
      aligned: { x: 4, y: 364, width: 320, height: 352 },
    })
  })

  it("resizes south below and aligned neighbors with height limits", () => {
    const target = layoutWindow(
      "target",
      { x: 4, y: 4, width: 632, height: 352 },
      { snapped: "top-left" }
    )
    const below = layoutWindow(
      "below",
      { x: 4, y: 364, width: 632, height: 352 },
      { snapped: "bottom-left" }
    )
    const aligned = layoutWindow(
      "aligned",
      { x: 644, y: 4, width: 632, height: 352 },
      { snapped: "top-right" }
    )

    const belowResult = resizeSnappedWindows(
      target,
      { x: 4, y: 4, width: 632, height: 552 },
      "s",
      { [target.id]: target, [below.id]: below }
    )
    expect(belowResult.rect).toEqual({
      x: 4,
      y: 4,
      width: 632,
      height: 504,
    })
    expect(belowResult.updates.below).toEqual({
      x: 4,
      y: 516,
      width: 632,
      height: 200,
    })

    const alignedResult = resizeSnappedWindows(
      target,
      { x: 4, y: 4, width: 632, height: 52 },
      "s",
      { [target.id]: target, [below.id]: below, [aligned.id]: aligned }
    )
    expect(alignedResult.rect).toEqual({
      x: 4,
      y: 4,
      width: 632,
      height: 200,
    })
    expect(alignedResult.updates).toEqual({
      below: { x: 4, y: 212, width: 632, height: 504 },
      aligned: { x: 644, y: 4, width: 632, height: 200 },
    })
  })

  it("resizes north above and aligned neighbors with height limits", () => {
    const target = layoutWindow(
      "target",
      { x: 4, y: 364, width: 632, height: 352 },
      { snapped: "bottom-left" }
    )
    const above = layoutWindow(
      "above",
      { x: 4, y: 4, width: 632, height: 352 },
      { snapped: "top-left" }
    )
    const aligned = layoutWindow(
      "aligned",
      { x: 644, y: 364, width: 632, height: 352 },
      { snapped: "bottom-right" }
    )

    const aboveResult = resizeSnappedWindows(
      target,
      { x: 4, y: 114, width: 632, height: 602 },
      "n",
      { [target.id]: target, [above.id]: above }
    )
    expect(aboveResult.rect).toEqual({
      x: 4,
      y: 212,
      width: 632,
      height: 504,
    })
    expect(aboveResult.updates.above).toEqual({
      x: 4,
      y: 4,
      width: 632,
      height: 200,
    })

    const alignedResult = resizeSnappedWindows(
      target,
      { x: 4, y: 614, width: 632, height: 102 },
      "n",
      { [target.id]: target, [above.id]: above, [aligned.id]: aligned }
    )
    expect(alignedResult.rect).toEqual({
      x: 4,
      y: 516,
      width: 632,
      height: 200,
    })
    expect(alignedResult.updates).toEqual({
      above: { x: 4, y: 4, width: 632, height: 504 },
      aligned: { x: 644, y: 516, width: 632, height: 200 },
    })
  })

  it("keeps the requested rect when no snapped neighbors match", () => {
    const target = layoutWindow("target", {
      x: 4,
      y: 4,
      width: 632,
      height: 352,
    })
    for (const direction of ["e", "w", "s", "n", "se", "nw"] as const) {
      const result = resizeSnappedWindows(
        target,
        { x: 20, y: 20, width: 500, height: 300 },
        direction,
        {
          [target.id]: target,
          other: layoutWindow(
            "other",
            {
              x: 900,
              y: 900,
              width: 100,
              height: 100,
            },
            { minimized: true }
          ),
        }
      )
      expect(result.rect).toEqual({
        x: 20,
        y: 20,
        width: 500,
        height: 300,
      })
      expect(result.updates).toEqual({})
    }
  })
})
