import { MACHINE, USER } from "@/lib/session/profile"
import { SKILL_FILES, SKILL_FILE_BY_PATH } from "@/lib/skills/files"
import { SKILL_CATEGORIES } from "@/lib/skills/skills"
import {
  appendTranscript,
  createInitialShellState,
  createInitialTranscript,
  handleTerminalInput,
  MAX_TRANSCRIPT_LENGTH,
  normalizeShellCwd,
  tokenizeTerminalInput,
  type TerminalShellState,
} from "@/lib/terminal/terminal-shell"

const FIXED_NOW = new Date("2026-12-23T12:34:56.000Z")
const TEST_USERNAME = USER.username

function stripAnsi(value: string) {
  let output = ""
  for (let index = 0; index < value.length; index++) {
    if (value[index] === "\x1b" && value[index + 1] === "[") {
      const end = value.indexOf("m", index + 2)
      if (end !== -1) {
        index = end
        continue
      }
    }
    output += value[index]
  }
  return output
}

function type(state: TerminalShellState, input: string) {
  return handleTerminalInput(state, input, {
    now: FIXED_NOW,
    username: TEST_USERNAME,
    theme: "dark",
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
    const context = {
      now: FIXED_NOW,
      username: "alice",
      theme: "dark" as const,
    }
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

  it("renders neofetch in two columns with theme and uptime", () => {
    const startedAt = new Date("2026-12-23T12:32:51.000Z")
    const result = handleTerminalInput(
      createInitialShellState(),
      "neofetch\r",
      {
        now: FIXED_NOW,
        username: TEST_USERNAME,
        theme: "light",
        startedAt,
      }
    )
    const logo = [
      "░█░█░█░█░█▀▄░█▀█░█▀█░█▀▀",
      "░█▀▄░░█░░█▀▄░█▀█░█░█░▀▀█",
      "░▀░▀░░▀░░▀░▀░▀░▀░▀▀▀░▀▀▀",
    ]
    const plain = stripAnsi(result.output)

    expect(plain).toContain(
      [
        `${logo[0]}  ${TEST_USERNAME}@${MACHINE.hostname}`,
        `${logo[1]}  ${"-".repeat(TEST_USERNAME.length + 1 + MACHINE.hostname.length)}`,
        `${logo[2]}  OS: ${MACHINE.osName} ${MACHINE.osVersion}`,
        `${" ".repeat(logo[0].length + 2)}Codename: ${MACHINE.codename}`,
      ].join("\r\n")
    )
    expect(plain).toContain("DE: KyraDE")
    expect(plain).toContain("Theme: light")
    expect(plain).toContain("Uptime: 2m 5s")
    expect(result.output).toContain(`\x1b[36m${logo[0]}\x1b[0m  `)
    expect(result.output).not.toContain("\x1b[33m")
    expect(result.output).not.toContain("\x1b[35m")
    expect(result.output).not.toContain("\x1b[31m")

    const longer = handleTerminalInput(
      createInitialShellState(),
      "neofetch\r",
      {
        now: FIXED_NOW,
        username: TEST_USERNAME,
        theme: "dark",
        startedAt: new Date("2026-12-23T09:30:51.000Z"),
      }
    )
    expect(stripAnsi(longer.output)).toContain("Uptime: 3h 4m 5s")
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

  it("edits and moves across surrogate pairs as whole code points", () => {
    let state = type(createInitialShellState(), "a🙂b").state
    expect(state.buffer).toBe("a🙂b")
    expect(state.cursor).toBe(4)

    state = type(state, "\x1b[D").state
    expect(state.cursor).toBe(3)
    state = type(state, "\x1b[D").state
    expect(state.cursor).toBe(1)
    state = type(state, "\x1b[C").state
    expect(state.cursor).toBe(3)

    state = type(state, "\x1b[3~").state
    expect(state.buffer).toBe("a🙂")
    expect(state.cursor).toBe(3)
    state = type(state, "\x1b[D").state
    expect(state.cursor).toBe(1)
    state = type(state, "\x1b[3~").state
    expect(state.buffer).toBe("a")
    expect(state.cursor).toBe(1)

    state = type(state, "🙂").state
    expect(state.buffer).toBe("a🙂")
    expect(state.cursor).toBe(3)
    state = type(state, "\x7f").state
    expect(state.buffer).toBe("a")
    expect(state.cursor).toBe(1)

    const lone = type(createInitialShellState(), "a\uDC00").state
    expect(type(lone, "\x7f").state.buffer).toBe("a")
  })

  it("renders cursor offsets by display width for wide characters", () => {
    let result = type(createInitialShellState(), "a漢b")
    expect(result.state.cursor).toBe(3)

    result = type(result.state, "\x1b[D")
    expect(result.output).toBe("\x1b[D")
    result = type(result.state, "\x1b[D")
    expect(result.state.cursor).toBe(1)
    expect(result.output).toBe("\x1b[D\x1b[D")

    result = type(result.state, "\x1b[C")
    expect(result.output).toBe("\x1b[C\x1b[C")

    result = type(result.state, "\x1b[D")
    result = type(result.state, "Z")
    expect(result.state.buffer).toBe("aZ漢b")
    expect(result.state.cursor).toBe(2)
    expect(result.output.endsWith("aZ漢b\x1b[3D")).toBe(true)
  })

  it("edits grapheme clusters as single units", () => {
    const family = "👨\u200D👩\u200D👧\u200D👦"
    const flag = "🇮🇩"
    let state = type(createInitialShellState(), `a${family}b`).state
    expect(state.cursor).toBe(state.buffer.length)

    state = type(state, "\x1b[D").state
    expect(state.cursor).toBe(1 + family.length)
    state = type(state, "\x1b[D").state
    expect(state.cursor).toBe(1)
    state = type(state, "\x1b[C").state
    expect(state.cursor).toBe(1 + family.length)
    state = type(state, "\x1b[D").state
    expect(state.cursor).toBe(1)

    state = type(state, "\x1b[3~").state
    expect(state.buffer).toBe("ab")
    expect(state.cursor).toBe(1)

    state = type(createInitialShellState(), `x${family}`).state
    state = type(state, "\x7f").state
    expect(state.buffer).toBe("x")
    expect(state.cursor).toBe(1)

    state = type(createInitialShellState(), `${flag}e\u0301`).state
    state = type(state, "\x7f").state
    expect(state.buffer).toBe(flag)
    expect(state.cursor).toBe(flag.length)
    state = type(state, "\x7f").state
    expect(state.buffer).toBe("")
    expect(state.cursor).toBe(0)

    state = type(createInitialShellState(), "e\u0301b").state
    state = type(state, "\x1b[D\x1b[D").state
    expect(state.cursor).toBe(0)
    state = type(state, "\x1b[C").state
    expect(state.cursor).toBe(2)
  })

  it("runs help, ls, cat, and echo", () => {
    let state = createInitialShellState()
    let result = run(state, "help")
    state = result.state
    expect(result.output).toContain("show this help")
    expect(result.output).toContain("Profile details stay")
    expect(result.output).toContain("change directory")
    expect(result.output).toContain("finder | browser | code | library | mail")

    result = run(state, "ls")
    state = result.state
    expect(result.output).toContain("Documents/")
    expect(result.output).toContain("skills/")
    expect(result.output).not.toContain("Projects/")
    expect(result.output).not.toContain("secret.txt")
    expect(result.output).not.toContain("coffee.log")
    expect(result.output).not.toContain("library/")

    result = run(state, "cat README.md")
    state = result.state
    expect(result.output).toContain("Rizky Fauzi Ilmi")
    expect(result.output).toContain("What is inside")

    result = run(state, "cat nope")
    state = result.state
    expect(result.output).toContain("cat: nope: No such file or directory")

    result = run(state, 'echo "hello world"')
    expect(result.output).toContain("hello world")
  })

  it("serves generated skill files and the skills command", () => {
    let state = createInitialShellState()
    let result = run(state, "ls")
    state = result.state
    expect(result.output).toContain("skills/")
    expect(result.output).toContain("skills.json")

    result = run(state, "ls skills")
    state = result.state
    expect(result.output).toContain("frontend.json")
    expect(result.output).toContain("backend.yaml")
    expect(result.output).toContain("tools.md")

    for (const file of SKILL_FILES) {
      result = run(state, `cat ${file.path}`)
      state = result.state
      const output = stripAnsi(result.output).replace(/\r\n/g, "\n")
      expect(output).toContain(file.content)
    }

    result = run(state, "skills --list")
    state = result.state
    const listed = stripAnsi(result.output)
    for (const category of SKILL_CATEGORIES) {
      expect(listed).toContain(category.title)
      for (const skill of category.skills) {
        expect(listed).toContain(skill.name)
      }
    }

    result = run(state, "skills --json")
    state = result.state
    const jsonOutput = stripAnsi(result.output).replace(/\r\n/g, "\n")
    expect(jsonOutput).toContain(SKILL_FILE_BY_PATH["skills.json"].content)

    result = run(state, "skills --category backend")
    state = result.state
    const backendOutput = stripAnsi(result.output)
    expect(backendOutput).toContain("Backend")
    expect(backendOutput).toContain("Node.js")
    expect(backendOutput).not.toContain("React")

    result = run(state, "skills --category nope")
    state = result.state
    expect(result.output).toContain("unknown category 'nope'")
    expect(result.output).toContain("usage: skills")

    result = run(state, "skills --category")
    state = result.state
    expect(result.output).toContain("requires an id")

    result = run(state, "skills --bogus")
    expect(result.output).toContain("unknown option '--bogus'")
    expect(result.output).toContain("usage: skills")
  })

  it("formats date from the supplied clock and date format", () => {
    const result = run(createInitialShellState(), "date")
    expect(result.output).toContain("23 Dec 2026 12:34:56 UTC")

    const twelveHour = handleTerminalInput(
      createInitialShellState(),
      "date\r",
      {
        now: FIXED_NOW,
        timeFormat: "12h",
        dateFormat: "yyyy-MM-dd",
        username: TEST_USERNAME,
        theme: "dark",
      }
    )
    expect(twelveHour.output).toContain("2026-12-23 12:34:56 PM UTC")

    const withoutSeconds = handleTerminalInput(
      createInitialShellState(),
      "date\r",
      {
        now: FIXED_NOW,
        timeFormat: "24h",
        showSeconds: false,
        dateFormat: "yyyy-MM-dd",
        username: TEST_USERNAME,
        theme: "dark",
      }
    )
    expect(withoutSeconds.output).toContain("2026-12-23 12:34 UTC")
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

    result = run(result.state, "open library")
    expect(result.effects).toEqual([{ type: "openApp", appId: "library" }])

    result = run(result.state, "open code")
    expect(result.effects).toEqual([{ type: "openApp", appId: "code" }])
    expect(result.output).toContain("Opening code...")

    result = run(result.state, "open music")
    expect(result.effects).toEqual([{ type: "openApp", appId: "music" }])
    expect(result.output).toContain("Opening music...")

    result = run(result.state, "open terminal")
    expect(result.effects).toEqual([])
    expect(result.output).toContain("open: unknown app 'terminal'")
    expect(result.output).toContain(
      "Try finder, browser, code, library, mail, or music."
    )

    result = run(result.state, "exit")
    expect(result.effects).toEqual([{ type: "closeWindow" }])
    expect(result.output).toContain("logout")
    expect(result.output.endsWith("$ ")).toBe(false)
  })

  it("launches the spectrum TUI and rejects unsupported arguments", () => {
    const launched = run(createInitialShellState(), "spectrum")
    expect(launched.effects).toEqual([{ type: "launchTui", id: "spectrum" }])
    expect(launched.state.history).toEqual(["spectrum"])
    expect(stripAnsi(launched.output)).toContain("$ ")
    expect(launched.output).not.toContain("KSE AUDIO SPECTRUM")

    const rejected = run(createInitialShellState(), "spectrum extra")
    expect(rejected.effects).toEqual([])
    expect(rejected.output).toContain("spectrum: unexpected argument 'extra'")
    expect(rejected.output).toContain("usage: spectrum")

    const help = run(createInitialShellState(), "help")
    expect(help.output).toContain("live audio spectrum player")
    const completed = type(createInitialShellState(), "spec\t")
    expect(completed.state.buffer).toBe("spectrum ")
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

  it("trims transcripts without newline boundaries", () => {
    const initial = "x".repeat(MAX_TRANSCRIPT_LENGTH + 5)
    const capped = appendTranscript(initial, "tail")

    expect(capped.startsWith("\x1b[0m")).toBe(true)
    expect(capped).toContain("tail")
    expect(capped.length).toBeLessThan(initial.length + 4)
  })

  it("handles cursor movement, home/end, delete, and CRLF pastes", () => {
    let state = type(createInitialShellState(), "abcd").state
    state = type(state, "\x1b[D\x1b[D").state
    expect(state.cursor).toBe(2)

    state = type(state, "\x1b[H\x1b[1~").state
    expect(state.cursor).toBe(0)

    state = type(state, "\x1b[F").state
    expect(state.cursor).toBe(4)

    state = type(state, "\x1b[H\x1b[4~").state
    expect(state.cursor).toBe(4)

    state = type(state, "\x1b[D\x1b[D\x1b[3~").state
    expect(state.buffer).toBe("abd")
    expect(state.cursor).toBe(2)

    state = type(state, "\x1b[F\x1b[3~").state
    expect(state.buffer).toBe("abd")

    state = type(state, "\x1b[H\x1b[D").state
    expect(state.cursor).toBe(0)

    const pasted = type(state, "echo hi\r\necho bye\r")
    expect(pasted.state.buffer).toBe("")
    expect(pasted.output).toContain("hi")
    expect(pasted.output).toContain("bye")
  })

  it("tracks draft and boundary history navigation", () => {
    const empty = type(createInitialShellState(), "\x1b[A\x1b[B")
    expect(empty.output).toBe("")
    expect(empty.state).toEqual(createInitialShellState())

    let state = run(createInitialShellState(), "echo one").state
    state = run(state, "echo two").state
    state = type(state, "draft").state

    state = type(state, "\x1b[A").state
    expect(state.buffer).toBe("echo two")
    state = type(state, "\x1b[A").state
    expect(state.buffer).toBe("echo one")
    state = type(state, "\x1b[A").state
    expect(state.buffer).toBe("echo one")

    state = type(state, "\x1b[B").state
    expect(state.buffer).toBe("echo two")
    state = type(state, "\x1b[B").state
    expect(state.buffer).toBe("draft")
    expect(state.historyIndex).toBeNull()
    state = type(state, "\x1b[B").state
    expect(state.buffer).toBe("draft")
  })

  it("completes unique commands and lists ambiguous or missing matches", () => {
    let result = type(createInitialShellState(), "whoa\t")
    expect(result.state.buffer).toBe("whoami ")

    result = type(createInitialShellState(), "zz\t")
    expect(result.state.buffer).toBe("zz")
    expect(result.output).not.toContain("\n")

    result = type(createInitialShellState(), "c\t")
    expect(result.state.buffer).toBe("c")
    expect(result.output).toContain("cat")
    expect(result.output).toContain("cd")
    expect(result.output).toContain("clear")

    result = type(createInitialShellState(), "echo x\t")
    expect(result.state.buffer).toBe("echo x")
    expect(result.output).not.toContain("\n")
  })

  it("skips OSC terminators and strips unsupported escapes", () => {
    expect(
      type(createInitialShellState(), "a\x1b]0;title\x1b\\b").state.buffer
    ).toBe("ab")
    expect(type(createInitialShellState(), "a\x1bOb").state.buffer).toBe("ab")
    expect(type(createInitialShellState(), "a\x1b").state.buffer).toBe("a")
    expect(type(createInitialShellState(), "a\x1b[").state.buffer).toBe("a")
    expect(type(createInitialShellState(), "abc\x03de").state.buffer).toBe("de")
  })

  it("caps the prompt buffer length", () => {
    const result = type(createInitialShellState(), "a".repeat(2005))
    expect(result.state.buffer).toHaveLength(2000)
  })

  it("supports additional shell commands and error branches", () => {
    const history = run(createInitialShellState(), "history")
    expect(stripAnsi(history.output)).toContain("history")
    let state = history.state
    let result = run(state, "ls skills/")
    expect(result.output).toContain("frontend.json")
    state = result.state

    result = run(state, "ls README.md")
    expect(result.output).toContain("README.md")
    state = result.state

    result = run(state, "cat README.md")
    expect(result.output).toContain("Rizky Fauzi Ilmi")
    state = result.state

    result = run(state, "cat profile.ts")
    expect(result.output).toContain("Software Developer")
    state = result.state

    result = run(state, "ls nope")
    expect(result.output).toContain("cannot access 'nope'")
    state = result.state

    result = run(state, "cat")
    expect(result.output).toContain("cat: missing file operand")
    state = result.state

    result = run(state, "skills")
    expect(result.output).toContain("Frontend")
    state = result.state

    result = run(state, "skills --category FRONTEND")
    expect(result.output).toContain("React")
    state = result.state

    result = run(state, "sudo please rm -rf /")
    expect(result.output).toContain("nice try")
    state = result.state

    result = run(state, "rm file")
    expect(result.output).toContain("Read-only file system")
    state = result.state

    result = run(state, "coffee")
    expect(result.output).toContain("caffeinated")
    state = result.state

    const fortune = run(state, "fortune")
    const fortunes = [
      "Ship small. Ship often. Drink water.",
      "There is no place like ~",
      "A clean desk is a sign of a stolen monitor.",
      "It works on my machine. That is why it is called a portfolio.",
    ]
    expect(fortunes.some((entry) => fortune.output.includes(entry))).toBe(true)
  })

  it("lists and reads paths from the shared Linux filesystem", () => {
    let result = run(createInitialShellState(), "ls /etc")
    expect(result.output).toContain("hostname")
    expect(result.output).toContain("os-release")

    result = run(result.state, "ls ~/skills")
    expect(result.output).toContain("frontend.json")

    result = run(result.state, "ls /var")
    expect(stripAnsi(result.output)).not.toContain("_")

    result = run(result.state, "ls SKILLS/")
    expect(result.output).toContain("backend.yaml")

    result = run(result.state, "ls /..")
    expect(result.output).toContain("escapes root")

    result = run(result.state, "cat /etc/hostname")
    expect(stripAnsi(result.output)).toContain(MACHINE.hostname)

    result = run(result.state, "cat ~/SKILLS/FRONTEND.JSON")
    expect(result.output).toContain("React")

    result = run(result.state, "cat skills")
    expect(result.output).toContain("Is a directory")

    result = run(result.state, "cat /..")
    expect(result.output).toContain("escapes root")
  })

  it("tracks cwd with cd and resolves relative commands", () => {
    const home = MACHINE.paths.home
    let result = run(createInitialShellState(), "cd Documents")
    expect(result.state.cwd).toBe(`${home}/Documents`)
    expect(stripAnsi(result.output)).toContain(":~/Documents$ ")

    result = run(result.state, "pwd")
    expect(stripAnsi(result.output)).toContain(`${home}/Documents`)

    result = run(result.state, "ls")
    expect(result.output).toContain("cv.pdf")
    expect(result.output).not.toContain("Documents/")

    result = run(result.state, "cat ../README.md")
    expect(result.output).toContain("Rizky Fauzi Ilmi")

    result = run(result.state, "open cv.pdf")
    expect(result.effects).toEqual([
      { type: "openFile", path: `${home}/Documents/cv.pdf` },
    ])

    result = run(result.state, "cd ../skills")
    expect(result.state.cwd).toBe(`${home}/skills`)
    expect(stripAnsi(result.output)).toContain(":~/skills$ ")
    expect(run(result.state, "ls").output).toContain("frontend.json")

    result = run(result.state, "cd /etc")
    expect(result.state.cwd).toBe("/etc")
    expect(stripAnsi(result.output)).toContain(":/etc$ ")
    expect(run(result.state, "ls").output).toContain("hostname")

    result = run(result.state, "cd")
    expect(result.state.cwd).toBe(home)
    expect(stripAnsi(result.output)).toContain(":~$ ")

    result = run(result.state, "cd nope")
    expect(result.output).toContain("cd: nope: No such file or directory")
    expect(result.state.cwd).toBe(home)

    result = run(result.state, "cd README.md")
    expect(result.output).toContain("cd: README.md: Not a directory")
    expect(result.state.cwd).toBe(home)

    result = run(result.state, "cd /..")
    expect(result.output).toContain("cd: /..: Path escapes root")
    expect(result.state.cwd).toBe(home)
  })

  it("normalizes persisted working directories", () => {
    const home = MACHINE.paths.home
    expect(normalizeShellCwd(undefined)).toBe(home)
    expect(normalizeShellCwd("")).toBe(home)
    expect(normalizeShellCwd("~/skills")).toBe(`${home}/skills`)
    expect(normalizeShellCwd("/etc")).toBe("/etc")
    expect(normalizeShellCwd("README.md")).toBe(home)
    expect(normalizeShellCwd("/missing")).toBe(home)
    expect(normalizeShellCwd("/..")).toBe(home)
  })

  it("warns on every write attempt and shell redirection", () => {
    const writeCommands = [
      ["mkdir", "cannot mkdir"],
      ["touch", "cannot create"],
      ["rm", "cannot delete"],
      ["mv", "cannot move"],
      ["cp", "cannot copy"],
    ] as const

    let state = createInitialShellState()
    for (const [command, expected] of writeCommands) {
      const result = run(state, `${command} source target`)
      state = result.state
      expect(result.output).toContain("Read-only file system")
      expect(result.output).toContain(expected)
    }

    for (const command of ["mkdir", "touch", "rm", "mv", "cp"]) {
      const result = run(state, command)
      state = result.state
      expect(result.output).toContain("Read-only file system")
    }

    let result = run(state, "echo hello > out.txt")
    expect(result.output).toContain("Read-only file system")
    expect(result.output).toContain("out.txt")
    state = result.state

    result = run(state, "echo hello >out.txt")
    expect(result.output).toContain("out.txt")
    state = result.state

    result = run(state, "echo hello >>")
    expect(result.output).toContain("Read-only file system")
    state = result.state

    result = run(state, 'echo "a > b"')
    expect(result.output).not.toContain("Read-only file system")
    expect(result.output).toContain("a > b")
  })

  it("opens files through the viewer effect and rejects directories", () => {
    let result = run(createInitialShellState(), "open README.md")
    expect(result.effects).toEqual([
      { type: "openFile", path: `${MACHINE.paths.home}/README.md` },
    ])
    expect(result.output).toContain("Opening README.md...")

    result = run(result.state, "open skills")
    expect(result.effects).toEqual([])
    expect(result.output).toContain("is a directory")

    result = run(result.state, "open /..")
    expect(result.output).toContain("unknown app")

    result = run(result.state, "open nope")
    expect(result.output).toContain("unknown app 'nope'")
  })

  it("tokenizes empty quoted strings and unclosed quotes", () => {
    expect(tokenizeTerminalInput('echo "" ""tail')).toEqual([
      "echo",
      "",
      "tail",
    ])
    expect(tokenizeTerminalInput('echo "open')).toEqual(["echo", "open"])
  })

  it("keeps neofetch uptime on real time when the OS clock is offset", () => {
    const startedAt = new Date("2026-12-23T12:32:51.000Z")
    const result = handleTerminalInput(
      createInitialShellState(),
      "neofetch\r",
      {
        now: new Date("2028-01-01T00:00:00.000Z"),
        realNow: FIXED_NOW,
        username: TEST_USERNAME,
        theme: "dark",
        startedAt,
      }
    )
    expect(stripAnsi(result.output)).toContain("Uptime: 2m 5s")
  })

  it("reports zero uptime when no start time is supplied", () => {
    const result = handleTerminalInput(
      createInitialShellState(),
      "neofetch\r",
      {
        now: FIXED_NOW,
        username: TEST_USERNAME,
        theme: "dark",
      }
    )
    expect(stripAnsi(result.output)).toContain("Uptime: 0s")
  })

  it("moves right, ignores backspace at the start, and handles blank repeats", () => {
    const state = type(createInitialShellState(), "abc\x1b[H\x1b[C").state
    expect(state.cursor).toBe(1)

    const backspace = type(createInitialShellState(), "\x7f")
    expect(backspace.state).toEqual(createInitialShellState())
    expect(backspace.output).toBe("")

    const blank = type(createInitialShellState(), "\r")
    expect(blank.state.history).toEqual([])
    expect(stripAnsi(blank.output)).toContain("$ ")

    const repeated = run(
      run(createInitialShellState(), "echo one").state,
      "echo one"
    )
    expect(repeated.state.history).toEqual(["echo one"])
  })

  it("handles leading whitespace, missing arguments, and ambient clock fallbacks", () => {
    expect(tokenizeTerminalInput("   ")).toEqual([])
    expect(tokenizeTerminalInput("  echo   'hi there'  ")).toEqual([
      "echo",
      "hi there",
    ])

    const context = { username: TEST_USERNAME, theme: "dark" as const }
    const theme = handleTerminalInput(
      createInitialShellState(),
      "theme\r",
      context
    )
    expect(theme.output).toContain("usage: theme")

    const open = handleTerminalInput(
      createInitialShellState(),
      "open\r",
      context
    )
    expect(open.output).toContain("open: unknown app '?'")

    const neofetch = handleTerminalInput(
      createInitialShellState(),
      "neofetch\r",
      context
    )
    expect(neofetch.output).toContain("Uptime")

    const fortune = handleTerminalInput(
      createInitialShellState(),
      "fortune\r",
      context
    )
    expect(stripAnsi(fortune.output).length).toBeGreaterThan(0)

    const date = handleTerminalInput(
      createInitialShellState(),
      "date\r",
      context
    )
    expect(date.output).toContain("UTC")
  })
})
