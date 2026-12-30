import { USER } from "@/lib/session/profile"

function createLocalStorage() {
  const data = new Map<string, string>()
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value)
    },
    removeItem: (key: string) => {
      data.delete(key)
    },
  }
}

describe("terminal session persistence", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetModules()
  })

  it("restores transcript, shell state, and session start after reload", async () => {
    const localStorage = createLocalStorage()
    vi.stubGlobal("window", { localStorage })
    vi.resetModules()

    const first = await import("@/store/terminal")
    first.useTerminalStore
      .getState()
      .ensureSession(
        "window-1",
        USER.username,
        new Date("2026-12-23T12:00:00.000Z")
      )
    first.useTerminalStore
      .getState()
      .processInput("window-1", "cd Documents\r", {
        theme: "dark",
      })
    first.useTerminalStore.getState().processInput("window-1", "echo hi\r", {
      theme: "dark",
      now: new Date("2026-12-23T12:01:00.000Z"),
    })
    first.useTerminalStore.getState().setActiveTui("window-1", "spectrum")
    const before = first.useTerminalStore.getState().sessions["window-1"]

    vi.resetModules()
    const second = await import("@/store/terminal")
    const restored = second.useTerminalStore.getState().sessions["window-1"]

    expect(restored).toEqual(before)
    expect(restored.activeTui).toBe("spectrum")
    expect(restored.shell.cwd.endsWith("/Documents")).toBe(true)
    expect(restored.transcript).toContain("hi")
    expect(
      second.useTerminalStore
        .getState()
        .ensureSession("window-1", USER.username)
    ).toBe(restored)

    const history = second.useTerminalStore
      .getState()
      .processInput("window-1", "\x1b[A", { theme: "dark" })
    expect(history?.output).toContain("echo hi")
  })

  it("coalesces keystroke writes and flushes on command submit", async () => {
    vi.useFakeTimers()
    try {
      const data = new Map<string, string>()
      const setItem = vi.fn((key: string, value: string) => {
        data.set(key, value)
      })
      const localStorage = {
        getItem: (key: string) => data.get(key) ?? null,
        setItem,
        removeItem: (key: string) => {
          data.delete(key)
        },
      }
      vi.stubGlobal("window", { localStorage })
      vi.resetModules()

      const store = await import("@/store/terminal")
      store.useTerminalStore.getState().ensureSession("window-1", USER.username)
      setItem.mockClear()

      store.useTerminalStore.getState().processInput("window-1", "e", {
        theme: "dark",
      })
      store.useTerminalStore.getState().processInput("window-1", "c", {
        theme: "dark",
      })
      expect(setItem).not.toHaveBeenCalled()

      vi.advanceTimersByTime(249)
      expect(setItem).not.toHaveBeenCalled()
      vi.advanceTimersByTime(1)
      expect(setItem).toHaveBeenCalledTimes(1)
      const persisted = JSON.parse(data.get("terminal") ?? "{}")
      expect(persisted.state.sessions["window-1"].shell.buffer).toBe("ec")

      setItem.mockClear()
      store.useTerminalStore.getState().processInput("window-1", "\r", {
        theme: "dark",
      })
      expect(setItem).toHaveBeenCalledTimes(1)
      const submitted = JSON.parse(data.get("terminal") ?? "{}")
      expect(submitted.state.sessions["window-1"].shell.history).toContain("ec")
    } finally {
      vi.useRealTimers()
    }
  })

  it("flushes pending writes on lifecycle events and clears timers on removal", async () => {
    vi.useFakeTimers()
    try {
      const data = new Map<string, string>()
      const setItem = vi.fn((key: string, value: string) => {
        data.set(key, value)
      })
      const listeners = new Map<string, () => void>()
      const localStorage = {
        getItem: (key: string) => data.get(key) ?? null,
        setItem,
        removeItem: (key: string) => {
          data.delete(key)
        },
      }
      vi.stubGlobal("window", {
        localStorage,
        addEventListener: vi.fn((type: string, handler: () => void) => {
          listeners.set(type, handler)
        }),
      })
      vi.resetModules()

      const store = await import("@/store/terminal")
      store.useTerminalStore.getState().ensureSession("window-1", USER.username)
      setItem.mockClear()

      store.useTerminalStore.getState().processInput("window-1", "a", {
        theme: "dark",
      })
      listeners.get("pagehide")?.()
      expect(setItem).toHaveBeenCalledTimes(1)

      // Repeated lifecycle flushes with no pending write are no-ops.
      listeners.get("beforeunload")?.()
      expect(setItem).toHaveBeenCalledTimes(1)

      // Submitting before the throttle elapses flushes and clears its timer.
      store.useTerminalStore.getState().processInput("window-1", "b", {
        theme: "dark",
      })
      store.useTerminalStore.getState().processInput("window-1", "\r", {
        theme: "dark",
      })
      expect(setItem).toHaveBeenCalledTimes(2)
      vi.advanceTimersByTime(500)
      expect(setItem).toHaveBeenCalledTimes(2)

      // Clearing persisted state drops a pending throttled write.
      setItem.mockClear()
      store.useTerminalStore.getState().processInput("window-1", "c", {
        theme: "dark",
      })
      await store.useTerminalStore.persist.clearStorage()
      vi.advanceTimersByTime(500)
      expect(setItem).not.toHaveBeenCalled()
    } finally {
      vi.useRealTimers()
    }
  })
})
