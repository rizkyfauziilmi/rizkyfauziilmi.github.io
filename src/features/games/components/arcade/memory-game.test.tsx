// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react"

import { MemoryGame } from "@/features/games/components/arcade/memory-game"
import { createMemoryMatch } from "@/lib/games/memory-match"

function cardButton(index: number) {
  return screen.getByRole("button", {
    name: new RegExp(`^Card ${index + 1},`),
  })
}

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe("MemoryGame", () => {
  it("resolves a mismatch after the reveal delay and ignores face-up clicks", () => {
    vi.useFakeTimers()
    vi.spyOn(Math, "random").mockReturnValue(0)
    render(<MemoryGame />)
    const board = createMemoryMatch(() => 0)
    const first = board.cards.findIndex((card) => card.value === 0)
    const secondSame = board.cards.findIndex(
      (card, index) => index !== first && card.value === 0
    )
    const different = board.cards.findIndex((card) => card.value !== 0)

    expect(screen.getByText("Moves 0")).toBeInTheDocument()
    expect(screen.getByText(/Find all 8 pairs/)).toBeInTheDocument()

    fireEvent.click(cardButton(first))
    expect(cardButton(first)).toHaveAccessibleName(/showing heart/)
    fireEvent.click(cardButton(first))
    expect(cardButton(first)).toHaveAccessibleName(/showing heart/)

    fireEvent.click(cardButton(different))
    expect(cardButton(different)).toHaveAccessibleName(
      /showing (star|ghost|crown|bolt|cherry|fish|rocket)/
    )
    expect(screen.getByText("Moves 1")).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(899)
    })
    expect(cardButton(first)).toHaveAccessibleName(/showing heart/)
    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(cardButton(first)).toHaveAccessibleName(/face down/)
    expect(cardButton(different)).toHaveAccessibleName(/face down/)

    fireEvent.click(cardButton(first))
    fireEvent.click(cardButton(secondSame))
    expect(cardButton(first)).toHaveAccessibleName(/matched heart/)
    expect(cardButton(first)).toBeDisabled()
    expect(screen.getByText("Pairs 1/8")).toBeInTheDocument()
  })

  it("focuses the first card and moves around the grid with arrow keys", () => {
    vi.useFakeTimers()
    vi.spyOn(Math, "random").mockReturnValue(0)
    render(<MemoryGame />)
    const board = createMemoryMatch(() => 0)

    expect(cardButton(0)).toHaveFocus()
    fireEvent.keyDown(cardButton(0), { key: "ArrowRight" })
    expect(cardButton(1)).toHaveFocus()
    fireEvent.keyDown(cardButton(1), { key: "ArrowDown" })
    expect(cardButton(5)).toHaveFocus()
    fireEvent.keyDown(cardButton(5), { key: "ArrowLeft" })
    expect(cardButton(4)).toHaveFocus()
    fireEvent.keyDown(cardButton(4), { key: "ArrowUp" })
    expect(cardButton(0)).toHaveFocus()
    fireEvent.keyDown(cardButton(0), { key: "ArrowUp" })
    expect(cardButton(0)).toHaveFocus()
    fireEvent.keyDown(cardButton(0), { key: "ArrowLeft", ctrlKey: true })
    expect(cardButton(0)).toHaveFocus()
    fireEvent.keyDown(cardButton(0), { key: "x" })
    expect(cardButton(0)).toHaveFocus()

    const first = board.cards.findIndex((card) => card.value === 0)
    const second = board.cards.findIndex(
      (card, index) => index !== first && card.value === 0
    )
    cardButton(first).focus()
    fireEvent.click(cardButton(first))
    cardButton(second).focus()
    fireEvent.click(cardButton(second))
    expect(cardButton(first)).toBeDisabled()
    expect(cardButton(second)).toBeDisabled()
    expect(document.activeElement).not.toBe(cardButton(second))
    expect(document.activeElement).toHaveAccessibleName(/^Card /)

    fireEvent.click(screen.getByRole("button", { name: "New game" }))
    expect(cardButton(0)).toHaveFocus()
  })

  it("clears the mismatch timer on unmount and wins after all pairs", () => {
    vi.useFakeTimers()
    vi.spyOn(Math, "random").mockReturnValue(0)
    const { unmount } = render(<MemoryGame />)
    const board = createMemoryMatch(() => 0)
    const first = board.cards.findIndex((card) => card.value === 0)
    const different = board.cards.findIndex((card) => card.value !== 0)
    fireEvent.click(cardButton(first))
    fireEvent.click(cardButton(different))
    unmount()

    const second = render(<MemoryGame />)
    for (let value = 0; value < 8; value += 1) {
      const indices = board.cards
        .map((card, index) => ({ card, index }))
        .filter(({ card }) => card.value === value)
        .map(({ index }) => index)
      fireEvent.click(cardButton(indices[0]))
      fireEvent.click(cardButton(indices[1]))
    }
    expect(screen.getByText(/All pairs matched/)).toBeInTheDocument()
    expect(screen.getByText("Pairs 8/8")).toBeInTheDocument()
    expect(cardButton(0)).toBeDisabled()

    fireEvent.click(screen.getByRole("button", { name: "New game" }))
    expect(screen.getByText("Moves 0")).toBeInTheDocument()
    expect(screen.getByText(/Find all 8 pairs/)).toBeInTheDocument()
    second.unmount()
  })
})
