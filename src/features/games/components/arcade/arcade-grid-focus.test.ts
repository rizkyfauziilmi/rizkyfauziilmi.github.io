import { findGridFocusTarget } from "@/features/games/components/arcade/arcade-grid-focus"

describe("findGridFocusTarget", () => {
  const enabled = () => false

  it("moves one cell in each arrow direction", () => {
    expect(findGridFocusTarget(4, 3, "ArrowLeft", enabled)).toBe(3)
    expect(findGridFocusTarget(4, 3, "ArrowRight", enabled)).toBe(5)
    expect(findGridFocusTarget(4, 3, "ArrowUp", enabled)).toBe(1)
    expect(findGridFocusTarget(4, 3, "ArrowDown", enabled)).toBe(7)
  })

  it("stops at grid edges without wrapping", () => {
    expect(findGridFocusTarget(0, 3, "ArrowLeft", enabled)).toBeNull()
    expect(findGridFocusTarget(0, 3, "ArrowUp", enabled)).toBeNull()
    expect(findGridFocusTarget(8, 3, "ArrowRight", enabled)).toBeNull()
    expect(findGridFocusTarget(8, 3, "ArrowDown", enabled)).toBeNull()
  })

  it("skips disabled cells and ignores non-arrow keys", () => {
    expect(
      findGridFocusTarget(0, 3, "ArrowRight", (index) => index === 1)
    ).toBe(2)
    expect(findGridFocusTarget(0, 3, "ArrowDown", (index) => index === 3)).toBe(
      6
    )
    expect(
      findGridFocusTarget(
        0,
        3,
        "ArrowRight",
        (index) => index === 1 || index === 2
      )
    ).toBeNull()
    expect(findGridFocusTarget(4, 3, "Enter", enabled)).toBeNull()
  })
})
