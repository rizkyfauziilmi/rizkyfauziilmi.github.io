// @vitest-environment jsdom
import { act, render } from "@testing-library/react"

import { ThemeProvider } from "@/components/theme-provider"
import { CodeTerminal } from "@/features/code/components/code-terminal"
import { USER } from "@/lib/session/profile"
import type { TerminalEffect } from "@/lib/terminal/terminal-shell"

const xtermHook = vi.hoisted(() => ({
  calls: [] as Array<{
    windowId: string
    username: string
    focused: boolean
    onEffect: (effect: TerminalEffect) => void
  }>,
}))

vi.mock("@/hooks/use-xterm", () => ({
  useXterm: (options: (typeof xtermHook.calls)[number]) => {
    xtermHook.calls.push(options)
    return { current: null }
  },
}))

describe("CodeTerminal", () => {
  beforeEach(() => {
    xtermHook.calls.length = 0
  })

  it("hosts an embedded surface with its label and close callback", () => {
    const onClose = vi.fn()

    render(
      <ThemeProvider defaultTheme="light" storageKey="code-terminal-theme">
        <CodeTerminal
          sessionId="window-1:terminal-2"
          label="Terminal 2"
          focused={false}
          onClose={onClose}
        />
      </ThemeProvider>
    )

    expect(xtermHook.calls).toHaveLength(1)
    expect(xtermHook.calls[0]).toMatchObject({
      windowId: "window-1:terminal-2",
      username: USER.username,
      focused: false,
    })

    const surface = document.querySelector("[data-terminal]")
    expect(surface).toHaveAttribute("aria-label", "Terminal 2")

    act(() => {
      xtermHook.calls[0].onEffect({ type: "closeWindow" })
    })
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
