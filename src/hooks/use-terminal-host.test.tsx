// @vitest-environment jsdom
import type * as React from "react"
import { act, renderHook } from "@testing-library/react"

import { ThemeProvider } from "@/components/theme-provider"
import { useTerminalHost } from "@/hooks/use-terminal-host"
import { HOME_PATH } from "@/lib/filesystem/filesystem"
import { USER } from "@/lib/session/profile"
import { useViewerStore } from "@/store/viewer"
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
      result.current.onEffect({ type: "openFile", path: "README.md" })
    })
    const viewer = Object.values(useWindowStore.getState().windows).find(
      (win) => win.appId === "viewer"
    )
    expect(viewer).toMatchObject({ title: "README.md" })
    expect(useViewerStore.getState().sessions[viewer!.id]).toEqual({
      path: `${HOME_PATH}/README.md`,
    })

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
