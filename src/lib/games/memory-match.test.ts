import {
  createMemoryMatch,
  flipMemoryCard,
  MEMORY_MATCH_PAIRS,
  resolveMemoryMismatch,
  type MemoryMatchState,
} from "@/lib/games/memory-match"

function fixedBoard(values: number[]): MemoryMatchState {
  return {
    cards: values.map((value, id) => ({
      id,
      value,
      flipped: false,
      matched: false,
    })),
    selected: [],
    moves: 0,
    status: "playing",
  }
}

describe("Memory Match logic", () => {
  it("creates eight shuffled pairs", () => {
    const game = createMemoryMatch(() => 0)
    expect(game.cards).toHaveLength(MEMORY_MATCH_PAIRS * 2)
    expect(game.moves).toBe(0)
    expect(game.status).toBe("playing")
    const counts = new Map<number, number>()
    for (const card of game.cards) {
      counts.set(card.value, (counts.get(card.value) ?? 0) + 1)
    }
    expect(counts.size).toBe(MEMORY_MATCH_PAIRS)
    expect([...counts.values()].every((count) => count === 2)).toBe(true)
  })

  it("flips cards, resolves mismatches, and counts moves", () => {
    const board = fixedBoard([0, 1, 0, 1])
    const first = flipMemoryCard(board, 0)
    expect(first.selected).toEqual([0])
    expect(first.cards[0].flipped).toBe(true)
    expect(flipMemoryCard(first, 0)).toBe(first)

    const mismatch = flipMemoryCard(first, 1)
    expect(mismatch.selected).toEqual([0, 1])
    expect(mismatch.moves).toBe(1)
    expect(flipMemoryCard(mismatch, 2)).toBe(mismatch)

    const resolved = resolveMemoryMismatch(mismatch)
    expect(resolved.selected).toEqual([])
    expect(resolved.cards[0].flipped).toBe(false)
    expect(resolved.cards[1].flipped).toBe(false)
    expect(resolveMemoryMismatch(resolved)).toBe(resolved)
  })

  it("matches pairs, removes them from play, and wins when all match", () => {
    const board = fixedBoard([0, 1, 0, 1])
    const first = flipMemoryCard(board, 0)
    const matched = flipMemoryCard(first, 2)
    expect(matched.selected).toEqual([])
    expect(matched.moves).toBe(1)
    expect(matched.cards[0].matched).toBe(true)
    expect(matched.cards[2].matched).toBe(true)
    expect(flipMemoryCard(matched, 0)).toBe(matched)
    expect(resolveMemoryMismatch(matched)).toBe(matched)

    const second = flipMemoryCard(matched, 1)
    const won = flipMemoryCard(second, 3)
    expect(won.status).toBe("won")
    expect(won.cards.every((card) => card.matched)).toBe(true)
    expect(flipMemoryCard(won, 1)).toBe(won)
  })
})
