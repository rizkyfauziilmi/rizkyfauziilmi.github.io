// @vitest-environment jsdom
import type * as React from "react"
import { act, renderHook } from "@testing-library/react"

import { ThemeProvider } from "@/components/theme-provider"
import { useTerminalHost } from "@/hooks/use-terminal-host"
import { USER } from "@/lib/session/profile"
import { useWindowStore } from "@/store/windows"

function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider defaultTheme="light" storageKey="host-test-theme">
      {children}
    </ThemeProvider>
  )
}

describe("useTerminalHost", () => {
  beforeEach(() => {
    window.localStorage.removeItem("host-test-theme")
    document.documentElement.classList.remove("light", "dark")
  })

  it("resolves the active username and translates shell effects", () => {
    const firstClose = vi.fn()
    const secondClose = vi.fn()
    const { result, rerender } = renderHook(
      ({ onClose }) => useTerminalHost(onClose),
      { initialProps: { onClose: firstClose }, wrapper }
    )

    expect(result.current.username).toBe(USER.username)

    act(() => {
      result.current.onEffect({ type: "openApp", appId: "library" })
    })
    expect(
      Object.values(useWindowStore.getState().windows).some(
        (win) => win.appId === "library"
      )
    ).toBe(true)

    act(() => {
      result.current.onEffect({ type: "setTheme", theme: "dark" })
    })
    expect(window.localStorage.getItem("host-test-theme")).toBe("dark")
    expect(document.documentElement).toHaveClass("dark")

    act(() => {
      result.current.onEffect({ type: "closeWindow" })
    })
    expect(firstClose).toHaveBeenCalledTimes(1)

    rerender({ onClose: secondClose })
    act(() => {
      result.current.onEffect({ type: "closeWindow" })
    })
    expect(firstClose).toHaveBeenCalledTimes(1)
    expect(secondClose).toHaveBeenCalledTimes(1)
  })
})
