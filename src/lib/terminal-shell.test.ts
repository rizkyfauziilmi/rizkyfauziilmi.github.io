import { describe, expect, it } from "vitest"

import { MACHINE, USER } from "@/lib/profile"
import {
  appendTranscript,
  createInitialShellState,
  createInitialTranscript,
  handleTerminalInput,
  MAX_TRANSCRIPT_LENGTH,
  tokenizeTerminalInput,
  type TerminalShellState,
} from "@/lib/terminal-shell"

const FIXED_NOW = new Date("2026-12-23T12:34:56.000Z")
const TEST_USERNAME = USER.username

function type(state: TerminalShellState, input: string) {
  return handleTerminalInput(state, input, {
    now: FIXED_NOW,
    username: TEST_USERNAME,
  })
}

function run(state: TerminalShellState, line: string) {
  return type(state, `${line}\r`)
}

describe("terminal shell", () => {
  it("builds the initial transcript with the active user prompt", () => {
    const transcript = createInitialTranscript(TEST_USERNAME)

    expect(transcript).toContain(`${MACHINE.osName} Terminal`)
    expect(transcript).toContain(`${TEST_USERNAME}@${MACHINE.hostname}`)
    expect(transcript).not.toContain("guest")
    expect(transcript.endsWith("$ ")).toBe(true)
  })

  it("uses the active session user for identity commands", () => {
    const context = { now: FIXED_NOW, username: "alice" }
    let result = handleTerminalInput(
      createInitialShellState(),
      "whoami\r",
      context
    )
    expect(result.output).toContain("alice")
    expect(result.output).toContain(`alice@${MACHINE.hostname}`)

    result = handleTerminalInput(result.state, "hostname\r", context)
    expect(result.output).toContain(MACHINE.hostname)

    result = handleTerminalInput(result.state, "pwd\r", context)
    expect(result.output).toContain(MACHINE.paths.home)

    result = handleTerminalInput(result.state, "neofetch\r", context)
    expect(result.output).toContain("alice")
    expect(result.output).toContain(MACHINE.hostname)
    expect(result.output).toContain(MACHINE.osName)
    expect(result.output).toContain(MACHINE.codename)
    expect(result.output).toContain(MACHINE.kernel)
    expect(result.output).toContain(MACHINE.architecture)
    expect(result.output).toContain(
      `${MACHINE.shell.name} ${MACHINE.shell.version}`
    )
    expect(result.output).not.toContain("guest")

    result = handleTerminalInput(result.state, "sudo ls\r", context)
    expect(result.output).toContain(
      "sudo: alice is not in the sudoers file. This incident will be reported."
    )
  })

  it("tokenizes quoted arguments", () => {
    expect(tokenizeTerminalInput(`echo "hello world" 'again'`)).toEqual([
      "echo",
      "hello world",
      "again",
    ])
  })

  it("edits the input line with backspace and cursor movement", () => {
    let state = createInitialShellState()
    let result = type(state, "abc")
    state = result.state
    expect(state.buffer).toBe("abc")

    result = type(state, "\x1b[D\x1b[D")
    state = result.state
    expect(state.cursor).toBe(1)

    result = type(state, "X")
    state = result.state
    expect(state.buffer).toBe("aXbc")
    expect(state.cursor).toBe(2)

    result = type(state, "\x7f")
    state = result.state
    expect(state.buffer).toBe("abc")
    expect(state.cursor).toBe(1)
  })

  it("runs help, ls, cat, and echo", () => {
    let state = createInitialShellState()
    let result = run(state, "help")
    state = result.state
    expect(result.output).toContain("show this help")
    expect(result.output).toContain("Profile details stay")

    result = run(state, "ls")
    state = result.state
    expect(result.output).toContain("secret.txt")

    result = run(state, "cat secret.txt")
    state = result.state
    expect(result.output).toContain("You found the terminal.")

    result = run(state, "cat nope")
    state = result.state
    expect(result.output).toContain("cat: nope: No such file or directory")

    result = run(state, 'echo "hello world"')
    expect(result.output).toContain("hello world")
  })

  it("formats date from the supplied clock", () => {
    const result = run(createInitialShellState(), "date")
    expect(result.output).toContain("2026-12-23 12:34:56 UTC")
  })

  it("returns effects for theme, open, and exit", () => {
    let result = run(createInitialShellState(), "theme dark")
    expect(result.effects).toEqual([{ type: "setTheme", theme: "dark" }])

    result = run(result.state, "theme light")
    expect(result.effects).toEqual([{ type: "setTheme", theme: "light" }])

    result = run(result.state, "theme system")
    expect(result.effects).toEqual([])
    expect(result.output).toContain("usage: theme [light|dark]")

    result = run(result.state, "theme nope")
    expect(result.effects).toEqual([])
    expect(result.output).toContain("usage: theme [light|dark]")

    result = run(result.state, "open notes")
    expect(result.effects).toEqual([{ type: "openApp", appId: "notes" }])

    result = run(result.state, "open terminal")
    expect(result.effects).toEqual([])
    expect(result.output).toContain("open: unknown app 'terminal'")

    result = run(result.state, "exit")
    expect(result.effects).toEqual([{ type: "closeWindow" }])
    expect(result.output).toContain("logout")
    expect(result.output.endsWith("$ ")).toBe(false)
  })

  it("supports clear, unknown commands, hidden commands, and history", () => {
    let state = createInitialShellState()
    let result = run(state, "clear")
    state = result.state
    expect(result.output).toContain("\x1b[2J\x1b[H")
    expect(result.output).toContain(`${TEST_USERNAME}@${MACHINE.hostname}`)

    result = run(state, "wat")
    state = result.state
    expect(result.output).toContain("command not found: wat. Type 'help'.")

    result = run(state, "sudo rm -rf /")
    state = result.state
    expect(result.output).toContain("nice try")

    result = run(state, "history")
    state = result.state
    expect(result.output).toContain("wat")
    expect(result.output).toContain("history")

    result = type(state, "\x1b[A")
    state = result.state
    expect(state.buffer).toBe("history")

    result = type(state, "\x1b[A")
    state = result.state
    expect(state.buffer).toBe("sudo rm -rf /")

    result = type(state, "\x1b[B\x1b[B")
    expect(result.state.buffer).toBe("")
  })

  it("handles ctrl+c, ctrl+l, and tab completion", () => {
    let result = type(createInitialShellState(), "abc\x03")
    expect(result.output).toContain("^C")
    expect(result.state.buffer).toBe("")

    result = type(result.state, "hel\t")
    expect(result.state.buffer).toBe("help ")

    result = type(result.state, "\x0c")
    expect(result.output).toContain("\x1b[2J\x1b[H")
  })

  it("ignores injected escape sequences and control characters", () => {
    const result = type(
      createInitialShellState(),
      "a\x1b[31mb\x1b]0;owned\x07c\x01"
    )
    expect(result.state.buffer).toBe("abc")
  })

  it("caps transcript growth at a newline boundary", () => {
    const initial = "line\n".repeat(30_000)
    const capped = appendTranscript(initial, "tail")

    expect(capped.length).toBeLessThanOrEqual(MAX_TRANSCRIPT_LENGTH + 4)
    expect(capped.endsWith("tail")).toBe(true)
    expect(capped.startsWith("\x1b[0m")).toBe(true)
  })
})
