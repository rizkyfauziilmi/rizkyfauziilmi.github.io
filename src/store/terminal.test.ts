import { MACHINE, USER } from "@/lib/session/profile"
import { useTerminalStore } from "@/store/terminal"
import { useWindowStore } from "@/store/windows"

function openTerminal() {
  useWindowStore.getState().openWindow("terminal")
  const win = Object.values(useWindowStore.getState().windows).at(-1)
  if (!win) throw new Error("terminal window not opened")
  return win.id
}

describe("terminal store", () => {
  it("creates one session per window and processes input", () => {
    const windowId = openTerminal()
    const first = useTerminalStore
      .getState()
      .ensureSession(windowId, USER.username)
    const second = useTerminalStore
      .getState()
      .ensureSession(windowId, USER.username)

    expect(second).toBe(first)
    expect(first.transcript).toContain(`${MACHINE.osName} Terminal`)
    expect(first.transcript).toContain(`${USER.username}@${MACHINE.hostname}`)

    const result = useTerminalStore
      .getState()
      .processInput(windowId, "whoami\r", { theme: "dark" })
    expect(result?.output).toContain(USER.username)
    expect(useTerminalStore.getState().sessions[windowId].transcript).toContain(
      "whoami"
    )
  })

  it("uses the active theme and session start time in neofetch", () => {
    const windowId = openTerminal()
    useTerminalStore
      .getState()
      .ensureSession(
        windowId,
        USER.username,
        new Date("2026-12-23T12:00:00.000Z")
      )

    const result = useTerminalStore
      .getState()
      .processInput(windowId, "neofetch\r", {
        theme: "light",
        now: new Date("2026-12-23T12:02:05.000Z"),
      })

    expect(result?.output).toContain("DE: KyraDE")
    expect(result?.output).toContain("Theme: light")
    expect(result?.output).toContain("Uptime: 2m 5s")
  })

  it("recreates a session when the active user changes", () => {
    const windowId = openTerminal()
    const first = useTerminalStore
      .getState()
      .ensureSession(windowId, USER.username)
    useTerminalStore
      .getState()
      .processInput(windowId, "echo hi\r", { theme: "dark" })

    const next = useTerminalStore.getState().ensureSession(windowId, "alice")

    expect(next).not.toBe(first)
    expect(next.username).toBe("alice")
    expect(next.activeTui).toBeNull()
    expect(next.transcript).toContain(`alice@${MACHINE.hostname}`)
    expect(next.transcript).not.toContain("echo hi")
  })

  it("tracks the active TUI per session and preserves it through input", () => {
    const windowId = openTerminal()
    const session = useTerminalStore
      .getState()
      .ensureSession(windowId, USER.username)
    expect(session.activeTui).toBeNull()

    useTerminalStore.getState().setActiveTui(windowId, "spectrum")
    expect(useTerminalStore.getState().sessions[windowId].activeTui).toBe(
      "spectrum"
    )

    useTerminalStore
      .getState()
      .processInput(windowId, "echo hi\r", { theme: "dark" })
    expect(useTerminalStore.getState().sessions[windowId].activeTui).toBe(
      "spectrum"
    )

    const before = useTerminalStore.getState().sessions
    useTerminalStore.getState().setActiveTui("missing", "spectrum")
    useTerminalStore.getState().setActiveTui(windowId, "spectrum")
    expect(useTerminalStore.getState().sessions).toBe(before)

    useTerminalStore.getState().setActiveTui(windowId, null)
    expect(useTerminalStore.getState().sessions[windowId].activeTui).toBeNull()
  })

  it("normalizes legacy sessions that lack an active TUI marker", () => {
    const windowId = openTerminal()
    const session = useTerminalStore
      .getState()
      .ensureSession(windowId, USER.username)
    const legacy = { ...session } as Partial<typeof session>
    delete legacy.activeTui
    useTerminalStore.setState({ sessions: { [windowId]: legacy as never } })

    const restored = useTerminalStore
      .getState()
      .ensureSession(windowId, USER.username)
    expect(restored.activeTui).toBeNull()
    expect(useTerminalStore.getState().sessions[windowId]).toBe(restored)
  })

  it("tracks the working directory independently per terminal window", () => {
    const first = openTerminal()
    const second = openTerminal()
    useTerminalStore.getState().ensureSession(first, USER.username)
    useTerminalStore.getState().ensureSession(second, USER.username)

    const result = useTerminalStore
      .getState()
      .processInput(first, "cd Documents\r", { theme: "dark" })
    expect(result?.output).toContain("~/Documents")
    expect(useTerminalStore.getState().sessions[first].shell.cwd).toBe(
      `${MACHINE.paths.home}/Documents`
    )
    expect(useTerminalStore.getState().sessions[second].shell.cwd).toBe(
      MACHINE.paths.home
    )

    const pwd = useTerminalStore
      .getState()
      .processInput(first, "pwd\r", { theme: "dark" })
    expect(pwd?.output).toContain(`${MACHINE.paths.home}/Documents`)
  })

  it("normalizes legacy sessions that lack a working directory", () => {
    const windowId = openTerminal()
    const session = useTerminalStore
      .getState()
      .ensureSession(windowId, USER.username)
    const legacy = {
      ...session,
      shell: { ...session.shell, cwd: undefined as never },
    }
    useTerminalStore.setState({ sessions: { [windowId]: legacy } })

    const restored = useTerminalStore
      .getState()
      .ensureSession(windowId, USER.username)
    expect(restored.shell.cwd).toBe(MACHINE.paths.home)
    expect(useTerminalStore.getState().sessions[windowId]).toBe(restored)
  })

  it("normalizes persisted working directories during rehydration", () => {
    const windowId = openTerminal()
    const session = useTerminalStore
      .getState()
      .ensureSession(windowId, USER.username)
    const merge = useTerminalStore.persist.getOptions().merge
    const state = useTerminalStore.getState()

    expect(merge?.(null, state)).toBe(state)

    const legacy = {
      ...session,
      shell: { ...session.shell, cwd: "/missing" },
    }
    const merged = merge?.({ sessions: { [windowId]: legacy } }, state)
    expect(merged?.sessions[windowId].shell.cwd).toBe(MACHINE.paths.home)
    expect(merged?.sessions[windowId].activeTui).toBeNull()
  })

  it("keeps the session when a window is minimized", () => {
    const windowId = openTerminal()
    useTerminalStore.getState().ensureSession(windowId, USER.username)
    useTerminalStore
      .getState()
      .processInput(windowId, "date\r", { theme: "dark" })

    useWindowStore.getState().minimizeWindow(windowId)

    expect(useTerminalStore.getState().sessions[windowId]).toBeDefined()
  })

  it("removes sessions when a window closes or the app quits", () => {
    const first = openTerminal()
    const second = openTerminal()
    useTerminalStore.getState().ensureSession(first, USER.username)
    useTerminalStore.getState().ensureSession(second, USER.username)
    useTerminalStore
      .getState()
      .ensureSession(`${first}:terminal-2`, USER.username)
    useTerminalStore
      .getState()
      .ensureSession(`${second}:terminal-2`, USER.username)

    useWindowStore.getState().closeWindow(first)
    expect(useTerminalStore.getState().sessions[first]).toBeUndefined()
    expect(
      useTerminalStore.getState().sessions[`${first}:terminal-2`]
    ).toBeUndefined()
    expect(useTerminalStore.getState().sessions[second]).toBeDefined()
    expect(
      useTerminalStore.getState().sessions[`${second}:terminal-2`]
    ).toBeDefined()

    useWindowStore.getState().quitApp("terminal")
    expect(useTerminalStore.getState().sessions).toEqual({})
  })

  it("persists only sessions and clears them when windows reset", () => {
    const windowId = openTerminal()
    useTerminalStore.getState().ensureSession(windowId, USER.username)
    useTerminalStore
      .getState()
      .processInput(windowId, "echo hi\r", { theme: "dark" })

    const partialize = useTerminalStore.persist.getOptions().partialize
    expect(partialize?.(useTerminalStore.getState())).toEqual({
      sessions: useTerminalStore.getState().sessions,
    })

    useWindowStore.getState().resetWindows()
    expect(useTerminalStore.getState().sessions).toEqual({})
  })

  it("ignores input and removals for missing sessions", () => {
    const windowId = openTerminal()
    useTerminalStore.getState().ensureSession(windowId, USER.username)

    expect(
      useTerminalStore
        .getState()
        .processInput("missing", "echo hi\r", { theme: "dark" })
    ).toBeNull()

    const before = useTerminalStore.getState().sessions
    useTerminalStore.getState().removeSessions([])
    useTerminalStore.getState().removeSessions(["missing"])
    expect(useTerminalStore.getState().sessions).toBe(before)
  })
})
