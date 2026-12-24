import { renderToString } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { SnakeGame } from "@/features/browser/components/pages/snake-game"

describe("SnakeGame", () => {
  it("renders the ready board and controls", () => {
    const html = renderToString(<SnakeGame />)

    expect(html).toContain("Offline arcade")
    expect(html).toContain("KSE Snake")
    expect(html).toContain(
      "Press Start, or move with arrow keys or WASD to begin."
    )
    expect(html).not.toContain("Press Start or Enter to play.")
    expect(html).toContain("Start")
    expect(html).toContain("Restart")
    expect(html).toContain('aria-label="Move up"')
    expect(html).toContain('aria-label="KSE Snake offline game"')
    const text = html.replace(/<!-- -->/g, "")
    expect(text).toContain("Score 0")
    expect(text).toContain("Best 0")
  })
})
