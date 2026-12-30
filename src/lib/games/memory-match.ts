/** Number of pairs on the Memory Match board. */
export const MEMORY_MATCH_PAIRS = 8

export type MemoryCard = {
  id: number
  value: number
  flipped: boolean
  matched: boolean
}

export type MemoryMatchState = {
  cards: MemoryCard[]
  selected: number[]
  moves: number
  status: "playing" | "won"
}

/** Creates a shuffled Memory Match board of eight symbol pairs. */
export function createMemoryMatch(
  random: () => number = Math.random
): MemoryMatchState {
  const values = Array.from({ length: MEMORY_MATCH_PAIRS }, (_, value) => value)
  const deck = [...values, ...values]
  for (let index = deck.length - 1; index > 0; index -= 1) {
    const swap = Math.min(index, Math.floor(random() * (index + 1)))
    const current = deck[index]
    deck[index] = deck[swap]
    deck[swap] = current
  }
  return {
    cards: deck.map((value, id) => ({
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

/**
 * Flips a hidden card. A second flip that matches clears the pair; a mismatch
 * stays face up until `resolveMemoryMismatch` hides it again.
 */
export function flipMemoryCard(
  state: MemoryMatchState,
  index: number
): MemoryMatchState {
  if (state.status === "won" || state.selected.length >= 2) return state
  const card = state.cards[index]
  if (card.matched || card.flipped) return state

  const cards = state.cards.map((item, itemIndex) =>
    itemIndex === index ? { ...item, flipped: true } : item
  )
  if (state.selected.length === 0) {
    return { ...state, cards, selected: [index] }
  }

  const firstIndex = state.selected[0]
  const first = cards[firstIndex]
  if (first.value === card.value) {
    const matchedCards = cards.map((item, itemIndex) =>
      itemIndex === firstIndex || itemIndex === index
        ? { ...item, matched: true }
        : item
    )
    const won = matchedCards.every((item) => item.matched)
    return {
      ...state,
      cards: matchedCards,
      selected: [],
      moves: state.moves + 1,
      status: won ? "won" : "playing",
    }
  }
  return {
    ...state,
    cards,
    selected: [firstIndex, index],
    moves: state.moves + 1,
  }
}

/** Hides an unmatched pair after its reveal delay. */
export function resolveMemoryMismatch(
  state: MemoryMatchState
): MemoryMatchState {
  if (state.selected.length !== 2) return state
  const selected = new Set(state.selected)
  return {
    ...state,
    cards: state.cards.map((card, index) =>
      selected.has(index) ? { ...card, flipped: false } : card
    ),
    selected: [],
  }
}
