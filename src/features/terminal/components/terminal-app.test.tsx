// @vitest-environment jsdom
import { act, render } from "@testing-library/react"

import { ThemeProvider } from "@/components/theme-provider"
import { TerminalApp } from "@/features/terminal/components/terminal-app"
import { USER } from "@/lib/session/profile"
import { useWindowStore } from "@/store/windows"

const xtermHook = vi.hoisted(() => ({
  calls: [] as Array<{
    windowId: string
    username: string
    focused: boolean
    onEffect: (
      effect: import("@/lib/terminal/terminal-shell").TerminalEffect
    ) => void
  }>,
}))

vi.mock("@/hooks/use-xterm", () => ({
  useXterm: (options: (typeof xtermHook.calls)[number]) => {
    xtermHook.calls.push(options)
    return { current: null }
  },
}))

describe("TerminalApp", () => {
  beforeEach(() => {
    xtermHook.calls.length = 0
    window.localStorage.removeItem("terminal-app-theme")
    document.documentElement.classList.remove("light", "dark")
  })

  it("connects the terminal surface and translates host effects", () => {
    useWindowStore.getState().openWindow("terminal")

    render(
      <ThemeProvider defaultTheme="light" storageKey="terminal-app-theme">
        <TerminalApp windowId="window-1" focused />
      </ThemeProvider>
    )

    expect(xtermHook.calls).toHaveLength(1)
    expect(xtermHook.calls[0]).toMatchObject({
      windowId: "window-1",
      username: USER.username,
      focused: true,
    })
    expect(xtermHook.calls[0]?.onEffect).toEqual(expect.any(Function))

    const surface = document.querySelector("[data-terminal]")
    expect(surface).not.toBeNull()
    expect(surface).toHaveAttribute("aria-label", "Terminal")

    const onEffect = xtermHook.calls[0].onEffect
    act(() => {
      onEffect({ type: "openApp", appId: "library" })
    })
    expect(
      Object.values(useWindowStore.getState().windows).some(
        (win) => win.appId === "library"
      )
    ).toBe(true)

    act(() => {
      onEffect({ type: "setTheme", theme: "dark" })
    })
    expect(window.localStorage.getItem("terminal-app-theme")).toBe("dark")
    expect(document.documentElement).toHaveClass("dark")

    act(() => {
      onEffect({ type: "closeWindow" })
    })
    expect(useWindowStore.getState().windows["window-1"]).toBeUndefined()
  })
})
