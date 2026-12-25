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
})
