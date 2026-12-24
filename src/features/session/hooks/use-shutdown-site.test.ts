// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react"

const { shutdownSite } = vi.hoisted(() => ({ shutdownSite: vi.fn() }))

vi.mock("@/lib/session/session", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/session/session")>()
  return { ...actual, shutdownSite }
})

import { useShutdownSite } from "@/features/session/hooks/use-shutdown-site"
import { useSessionStore } from "@/store/session"

describe("useShutdownSite", () => {
  beforeEach(() => {
    shutdownSite.mockClear()
  })

  it("closes the site only while the shutdown screen is active", () => {
    useSessionStore.setState({ screen: "lock" })
    renderHook(() => useShutdownSite())
    expect(shutdownSite).not.toHaveBeenCalled()

    act(() => {
      useSessionStore.setState({ screen: "shutdown" })
    })
    expect(shutdownSite).toHaveBeenCalledTimes(1)

    act(() => {
      useSessionStore.setState({ screen: "desktop" })
    })
    expect(shutdownSite).toHaveBeenCalledTimes(1)
  })
})
