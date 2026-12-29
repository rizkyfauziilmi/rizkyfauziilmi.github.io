const ARROW_DELTAS: Record<string, { row: number; column: number }> = {
  ArrowLeft: { row: 0, column: -1 },
  ArrowRight: { row: 0, column: 1 },
  ArrowUp: { row: -1, column: 0 },
  ArrowDown: { row: 1, column: 0 },
}

/** Returns the next enabled cell index in an arrow direction, or null when none exists. */
export function findGridFocusTarget(
  index: number,
  size: number,
  key: string,
  isDisabled: (index: number) => boolean
): number | null {
  const delta = ARROW_DELTAS[key]
  if (!delta) return null
  let row = Math.floor(index / size) + delta.row
  let column = (index % size) + delta.column
  while (row >= 0 && row < size && column >= 0 && column < size) {
    const candidate = row * size + column
    if (!isDisabled(candidate)) return candidate
    row += delta.row
    column += delta.column
  }
  return null
}
