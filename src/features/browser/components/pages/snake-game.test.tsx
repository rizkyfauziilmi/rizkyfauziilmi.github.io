// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { SnakeGame } from "@/features/browser/components/pages/snake-game"

describe("SnakeGame", () => {
  it("renders the ready board and controls", () => {
    render(<SnakeGame />)

    expect(screen.getByText("Offline arcade")).toBeInTheDocument()
    expect(screen.getByText("KSE Snake")).toBeInTheDocument()
    expect(
      screen.getByText("Press Start, or move with arrow keys or WASD to begin.")
    ).toBeInTheDocument()
    expect(
      screen.queryByText("Press Start or Enter to play.")
    ).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Start" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Restart" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Move up" })).toHaveAttribute(
      "aria-label",
      "Move up"
    )
    expect(screen.getByLabelText("KSE Snake offline game")).toBeInTheDocument()
    expect(screen.getByText(/Score 0/)).toBeInTheDocument()
    expect(screen.getByText(/Best 0/)).toBeInTheDocument()
  })
})
