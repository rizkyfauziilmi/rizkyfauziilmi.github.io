import stringWidth from "string-width"

import { formatClockTime, formatDate } from "@/lib/common/date"
import type { ReadOnlyFileSystemError } from "@/lib/filesystem/errors"
import {
  copyPath,
  createFile,
  deletePath,
  findNode,
  HOME_PATH,
  mkdir,
  movePath,
  readdir,
  readFile,
  writeFile,
} from "@/lib/filesystem/filesystem"
import type { AppId } from "@/lib/window/apps"
import { SKILL_FILE_BY_PATH } from "@/lib/skills/files"
import { SKILL_CATEGORIES, type SkillCategory } from "@/lib/skills/skills"
import { MACHINE, USER } from "@/lib/session/profile"
import type { TimeFormat } from "@/lib/system/os-clock"
import type { ResolvedTheme, Theme } from "@/lib/system/theme"

const RESET = "\x1b[0m"
const CLEAR_SCREEN = "\x1b[2J\x1b[H"
const HISTORY_LIMIT = 100
const INPUT_LIMIT = 2000
/** Maximum persisted transcript size; older lines are trimmed first. */
export const MAX_TRANSCRIPT_LENGTH = 100_000

const OPENABLE_APPS: AppId[] = [
  "finder",
  "browser",
  "code",
  "library",
  "mail",
  "music",
]

export type TerminalTheme = Extract<Theme, "light" | "dark">

/** Interactive terminal UIs launched by a shell command. */
export type TerminalTuiId = "spectrum"

/** Side effects requested by a shell command and applied by the xterm host. */
export type TerminalEffect =
  | { type: "openApp"; appId: AppId }
  | { type: "openFile"; path: string }
  | { type: "setTheme"; theme: TerminalTheme }
  | { type: "closeWindow" }
  | { type: "launchTui"; id: TerminalTuiId }

/** In-progress prompt line, working directory, and draft/history tracking. */
export type TerminalShellState = {
  cwd: string
  buffer: string
  cursor: number
  history: string[]
  historyIndex: number | null
  draft: string
}

/** Ambient values injected so shell commands stay deterministic and testable. */
export type TerminalInputContext = {
  /** Simulated OS wall-clock instant used by `date` and other clock output. */
  now?: Date
  /** Real elapsed-time instant used by uptime measurements. */
  realNow?: Date
  timeFormat?: TimeFormat
  showSeconds?: boolean
  dateFormat?: string
  username: string
  theme: ResolvedTheme
  startedAt?: Date
}

export type TerminalInputResult = {
  state: TerminalShellState
  output: string
  effects: TerminalEffect[]
}

type CommandResult = {
  lines: string[]
  effects: TerminalEffect[]
  cwd?: string
  clear?: boolean
  exit?: boolean
}

const tone = (code: string, text: string) => `\x1b[${code}m${text}${RESET}`
const bold = (text: string) => tone("1", text)
const dim = (text: string) => tone("2", text)
const red = (text: string) => tone("31", text)
const green = (text: string) => tone("32", text)
const yellow = (text: string) => tone("33", text)
const cyan = (text: string) => tone("36", text)
const magenta = (text: string) => tone("35", text)

const WELCOME_LINES = [
  `${bold(green(`${MACHINE.osName} Terminal`))} ${dim(`v${MACHINE.osVersion}`)}`,
  dim(
    "You found the secret terminal. The real portfolio lives in the desktop apps."
  ),
  `Type ${bold("help")} to see what this shell can do.`,
  "",
]

const HELP_LINES = [
  `${bold(`${MACHINE.osName} Terminal`)} ${dim("— easter egg build")}`,
  "",
  "Profile details stay in Finder, Library, Mail, and Browser.",
  "",
  `${cyan("help")}              show this help`,
  `${cyan("ls [path]")}         list files`,
  `${cyan("cd [dir]")}          change directory`,
  `${cyan("cat <file>")}        read a file`,
  `${cyan("whoami")}            current user`,
  `${cyan("hostname")}          machine name`,
  `${cyan("date")}              current date`,
  `${cyan("pwd")}               current directory`,
  `${cyan("echo <text>")}       print text`,
  `${cyan("neofetch")}          system info`,
  `${cyan("theme <mode>")}      light | dark`,
  `${cyan("open <app>")}        finder | browser | code | library | mail | music`,
  `${cyan("skills")}            skills --list | --json | --category <id>`,
  `${cyan("spectrum")}          live audio spectrum player`,
  `${cyan("history")}           command history`,
  `${cyan("clear")}             clear screen`,
  `${cyan("exit")}              close terminal`,
  "",
  dim("Some commands are not listed. poke around."),
]

const NEOFETCH_LOGO = [
  "░█░█░█░█░█▀▄░█▀█░█▀█░█▀▀",
  "░█▀▄░░█░░█▀▄░█▀█░█░█░▀▀█",
  "░▀░▀░░▀░░▀░▀░▀░▀░▀▀▀░▀▀▀",
]
const NEOFETCH_LOGO_WIDTH = Math.max(
  ...NEOFETCH_LOGO.map((line) => line.length)
)
const NEOFETCH_COLUMN_GAP = "  "

/** Builds the right-hand info column for the `neofetch` columns layout. */
function buildNeofetchInfo(
  username: string,
  context: TerminalInputContext,
  now: Date
) {
  const fields: Array<[string, string]> = [
    ["OS", `${MACHINE.osName} ${MACHINE.osVersion}`],
    ["Codename", MACHINE.codename],
    ["Kernel", MACHINE.kernel],
    ["Architecture", MACHINE.architecture],
    ["Shell", `${MACHINE.shell.name} ${MACHINE.shell.version}`],
    ["DE", "KyraDE"],
    ["Theme", context.theme],
    ["Uptime", formatUptime(context.startedAt, now)],
  ]
  const header = `${bold(username)}@${bold(MACHINE.hostname)}`
  const separator = dim(
    "-".repeat(username.length + 1 + MACHINE.hostname.length)
  )

  return [
    header,
    separator,
    ...fields.map(([label, value]) => `${label}: ${value}`),
  ]
}

/** Renders the ASCII logo and system info side by side. */
function buildNeofetch(username: string, context: TerminalInputContext) {
  const now = context.now ?? new Date()
  const elapsedNow = context.realNow ?? now
  const logoLines = NEOFETCH_LOGO.map((line) => cyan(line))
  const infoLines = buildNeofetchInfo(username, context, elapsedNow)
  const rowCount = Math.max(logoLines.length, infoLines.length)
  // Blank logo padding keeps info aligned when info outlasts the logo rows.
  const blankLogo = " ".repeat(NEOFETCH_LOGO_WIDTH + NEOFETCH_COLUMN_GAP.length)
  const lines: string[] = []

  for (let index = 0; index < rowCount; index++) {
    const logo = logoLines[index]
    const info = infoLines[index]
    if (info === undefined) {
      lines.push(logo ?? "")
    } else if (logo === undefined) {
      lines.push(`${blankLogo}${info}`)
    } else {
      lines.push(`${logo}${NEOFETCH_COLUMN_GAP}${info}`)
    }
  }

  return lines
}

function formatUptime(startedAt: Date | undefined, now: Date) {
  const totalSeconds = Math.max(
    0,
    Math.floor((now.getTime() - (startedAt ?? now).getTime()) / 1000)
  )
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`
  if (minutes > 0) return `${minutes}m ${seconds}s`
  return `${seconds}s`
}

function splitFileLines(content: string) {
  return content.replace(/\n$/, "").split("\n")
}

const SKILL_NAME_WIDTH = Math.max(
  12,
  ...SKILL_CATEGORIES.flatMap((category) =>
    category.skills.map((skill) => skill.name.length)
  )
)
const SKILLS_USAGE = `usage: skills [--list | --json | --category <${SKILL_CATEGORIES.map((category) => category.id).join("|")}>]`

function buildSkillsOutput(categories: SkillCategory[]) {
  const total = categories.reduce(
    (count, category) => count + category.skills.length,
    0
  )
  const lines = [
    `${bold("Skills")} ${dim(
      `(${total} across ${categories.length} ${
        categories.length === 1 ? "category" : "categories"
      })`
    )}`,
  ]

  for (const category of categories) {
    lines.push("", bold(cyan(category.title)))
    for (const skill of category.skills) {
      lines.push(`  ${cyan(skill.name.padEnd(SKILL_NAME_WIDTH))}`)
    }
  }

  return lines
}

const FORTUNES = [
  "Ship small. Ship often. Drink water.",
  "There is no place like ~",
  "A clean desk is a sign of a stolen monitor.",
  "It works on my machine. That is why it is called a portfolio.",
]

const COMMAND_NAMES = [
  "help",
  "ls",
  "cd",
  "cat",
  "whoami",
  "hostname",
  "date",
  "pwd",
  "echo",
  "neofetch",
  "theme",
  "open",
  "mkdir",
  "touch",
  "rm",
  "mv",
  "cp",
  "skills",
  "spectrum",
  "history",
  "clear",
  "exit",
]

/** Creates an empty editable prompt state at the home directory. */
export function createInitialShellState(): TerminalShellState {
  return {
    cwd: HOME_PATH,
    buffer: "",
    cursor: 0,
    history: [],
    historyIndex: null,
    draft: "",
  }
}

/** Normalizes persisted working directories to an existing directory path. */
export function normalizeShellCwd(value: unknown): string {
  if (typeof value !== "string" || value === "") return HOME_PATH
  try {
    const node = findNode(value)
    return node?.kind === "directory" ? node.path : HOME_PATH
  } catch {
    return HOME_PATH
  }
}

/** Builds the welcome banner and initial `username@host:~$` prompt. */
export function createInitialTranscript(username: string) {
  return `${formatLines(WELCOME_LINES)}${renderPrompt(username)}`
}

/**
 * Splits terminal input like a minimal shell: quotes group whitespace, empty
 * quoted strings still produce an argument, and escapes/operators are not parsed.
 */
export function tokenizeTerminalInput(input: string): string[] {
  const tokens: string[] = []
  let token = ""
  let quote: '"' | "'" | null = null
  let hasToken = false

  for (const char of input) {
    if (quote) {
      if (char === quote) {
        quote = null
      } else {
        token += char
      }
      hasToken = true
      continue
    }
    if (char === '"' || char === "'") {
      quote = char
      hasToken = true
      continue
    }
    if (/\s/.test(char)) {
      if (hasToken) {
        tokens.push(token)
        token = ""
        hasToken = false
      }
      continue
    }
    token += char
    hasToken = true
  }

  if (hasToken) {
    tokens.push(token)
  }

  return tokens
}

/**
 * Appends output while keeping the transcript under `MAX_TRANSCRIPT_LENGTH`.
 * Trimming happens at a line boundary and prepends an ANSI reset.
 */
export function appendTranscript(current: string, chunk: string) {
  const next = current + chunk
  if (next.length <= MAX_TRANSCRIPT_LENGTH) {
    return next
  }
  // Trim at a line boundary so an ANSI escape sequence is never cut in half,
  // then reset SGR so the remaining transcript starts with default colors.
  const cutoff = next.length - MAX_TRANSCRIPT_LENGTH
  const lineStart = next.indexOf("\n", cutoff)
  const trimmed =
    lineStart === -1 ? next.slice(cutoff) : next.slice(lineStart + 1)
  return `${RESET}${trimmed}`
}

/**
 * Processes raw xterm input (printable text, paste, and key escape sequences).
 * Handles local line editing/history/tab completion and executes a command
 * only when Enter is pressed; never mutates the input state.
 */
export function handleTerminalInput(
  state: TerminalShellState,
  data: string,
  context: TerminalInputContext
): TerminalInputResult {
  const username = context.username
  let current = state
  const chunks: string[] = []
  const effects: TerminalEffect[] = []
  // xterm emits raw key input one sequence at a time; decode editor keys and
  // printable code points here. Line editing stays local until Enter.
  let index = 0
  let previousWasCarriageReturn = false

  while (index < data.length) {
    // Known keys must run before the generic escape-sequence skipper below.
    if (data.startsWith("\x1b[A", index)) {
      index += 3
      previousWasCarriageReturn = false
      const recalled = recallHistory(current, -1, username)
      current = recalled.state
      chunks.push(recalled.output)
      continue
    }
    if (data.startsWith("\x1b[B", index)) {
      index += 3
      previousWasCarriageReturn = false
      const recalled = recallHistory(current, 1, username)
      current = recalled.state
      chunks.push(recalled.output)
      continue
    }
    if (data.startsWith("\x1b[C", index)) {
      index += 3
      previousWasCarriageReturn = false
      const moved = moveCursorTo(
        current,
        nextGraphemeIndex(current.buffer, current.cursor)
      )
      current = moved.state
      chunks.push(moved.output)
      continue
    }
    if (data.startsWith("\x1b[D", index)) {
      index += 3
      previousWasCarriageReturn = false
      const moved = moveCursorTo(
        current,
        previousGraphemeIndex(current.buffer, current.cursor)
      )
      current = moved.state
      chunks.push(moved.output)
      continue
    }
    if (data.startsWith("\x1b[H", index) || data.startsWith("\x1b[1~", index)) {
      index += data.startsWith("\x1b[H", index) ? 3 : 4
      previousWasCarriageReturn = false
      const moved = moveCursorTo(current, 0)
      current = moved.state
      chunks.push(moved.output)
      continue
    }
    if (data.startsWith("\x1b[F", index) || data.startsWith("\x1b[4~", index)) {
      index += data.startsWith("\x1b[F", index) ? 3 : 4
      previousWasCarriageReturn = false
      const moved = moveCursorTo(current, current.buffer.length)
      current = moved.state
      chunks.push(moved.output)
      continue
    }
    if (data.startsWith("\x1b[3~", index)) {
      index += 4
      previousWasCarriageReturn = false
      if (current.cursor < current.buffer.length) {
        current = {
          ...current,
          buffer:
            current.buffer.slice(0, current.cursor) +
            current.buffer.slice(
              nextGraphemeIndex(current.buffer, current.cursor)
            ),
        }
        chunks.push(redrawLine(current, username))
      }
      continue
    }
    if (data[index] === "\x1b") {
      index += consumeEscapeSequence(data, index)
      previousWasCarriageReturn = false
      continue
    }

    const codePoint = data.codePointAt(index)
    if (codePoint === undefined) break
    const char = String.fromCodePoint(codePoint)
    index += char.length

    if (char === "\r" || char === "\n") {
      // Normalize CRLF so a pasted "\r\n" submits only once.
      if (char === "\n" && previousWasCarriageReturn) {
        previousWasCarriageReturn = false
        continue
      }
      previousWasCarriageReturn = char === "\r"
      const submitted = submitLine(current, context)
      current = submitted.state
      chunks.push(submitted.output)
      effects.push(...submitted.effects)
      continue
    }
    previousWasCarriageReturn = false

    if (char === "\x7f" || char === "\b") {
      if (current.cursor > 0) {
        const previous = previousGraphemeIndex(current.buffer, current.cursor)
        current = {
          ...current,
          cursor: previous,
          buffer:
            current.buffer.slice(0, previous) +
            current.buffer.slice(current.cursor),
        }
        chunks.push(redrawLine(current, username))
      }
      continue
    }
    // Ctrl+C cancels the current edit; Ctrl+L clears screen and redraws prompt.
    if (char === "\x03") {
      current = {
        ...current,
        buffer: "",
        cursor: 0,
        historyIndex: null,
        draft: "",
      }
      chunks.push(`^C\r\n${renderPromptLine(current, username)}`)
      continue
    }
    if (char === "\x0c") {
      chunks.push(`${CLEAR_SCREEN}${renderPromptLine(current, username)}`)
      continue
    }
    if (char === "\t") {
      const completed = completeCommand(current, username)
      current = completed.state
      chunks.push(completed.output)
      continue
    }
    if (codePoint < 0x20) {
      continue
    }
    if (current.buffer.length >= INPUT_LIMIT) {
      continue
    }
    const buffer =
      current.buffer.slice(0, current.cursor) +
      char +
      current.buffer.slice(current.cursor)
    current = {
      ...current,
      buffer,
      cursor: current.cursor + char.length,
    }
    chunks.push(redrawLine(current, username))
  }

  return { state: current, output: chunks.join(""), effects }
}

// Skip escape sequences that xterm sends for unsupported keys (F1-F12,
// modified arrows, mouse reports). CSI ends at its final byte; OSC/DCS/APC
// strings end at BEL or ST; every other escape is two characters.
function consumeEscapeSequence(data: string, start: number) {
  let index = start + 1
  if (data[index] === "[") {
    index += 1
    while (index < data.length && /[0-9;?]/.test(data[index])) {
      index += 1
    }
    if (index < data.length) {
      index += 1
    }
    return index - start
  }
  if (data[index] === "]" || data[index] === "P" || data[index] === "_") {
    index += 1
    while (index < data.length) {
      if (data.charCodeAt(index) === 0x07) {
        index += 1
        break
      }
      if (data[index] === "\x1b" && data[index + 1] === "\\") {
        index += 2
        break
      }
      index += 1
    }
    return index - start
  }
  return Math.min(2, data.length - start)
}

// Up from the prompt stashes the in-progress line as a draft; moving Down past
// the newest history entry restores it. Recalled lines place the caret at end.
function recallHistory(
  state: TerminalShellState,
  direction: -1 | 1,
  username: string
) {
  if (state.history.length === 0) {
    return { state, output: "" }
  }
  if (direction === -1) {
    if (state.historyIndex === null) {
      const historyIndex = state.history.length - 1
      const next = {
        ...state,
        draft: state.buffer,
        historyIndex,
        buffer: state.history[historyIndex],
        cursor: state.history[historyIndex].length,
      }
      return { state: next, output: redrawLine(next, username) }
    }
    if (state.historyIndex === 0) {
      return { state, output: "" }
    }
    const historyIndex = state.historyIndex - 1
    const next = {
      ...state,
      historyIndex,
      buffer: state.history[historyIndex],
      cursor: state.history[historyIndex].length,
    }
    return { state: next, output: redrawLine(next, username) }
  }

  if (state.historyIndex === null) {
    return { state, output: "" }
  }
  if (state.historyIndex < state.history.length - 1) {
    const historyIndex = state.historyIndex + 1
    const next = {
      ...state,
      historyIndex,
      buffer: state.history[historyIndex],
      cursor: state.history[historyIndex].length,
    }
    return { state: next, output: redrawLine(next, username) }
  }
  const next = {
    ...state,
    historyIndex: null,
    buffer: state.draft,
    cursor: state.draft.length,
  }
  return { state: next, output: redrawLine(next, username) }
}

const GRAPHEME_SEGMENTER = new Intl.Segmenter(undefined, {
  granularity: "grapheme",
})

function previousGraphemeIndex(value: string, index: number) {
  if (index <= 0) return 0
  let previous = 0
  for (const { index: segmentIndex } of GRAPHEME_SEGMENTER.segment(
    value.slice(0, index)
  )) {
    previous = segmentIndex
  }
  return previous
}

function nextGraphemeIndex(value: string, index: number) {
  if (index >= value.length) return value.length
  for (const { segment } of GRAPHEME_SEGMENTER.segment(value.slice(index))) {
    return index + segment.length
  }
  return value.length
}

/** Moves the logical cursor with ANSI left/right sequences instead of repainting. */
function moveCursorTo(state: TerminalShellState, cursor: number) {
  if (cursor === state.cursor) {
    return { state, output: "" }
  }
  const delta = cursor - state.cursor
  const width = stringWidth(
    delta < 0
      ? state.buffer.slice(cursor, state.cursor)
      : state.buffer.slice(state.cursor, cursor)
  )
  const sequence = delta < 0 ? "\x1b[D" : "\x1b[C"
  return {
    state: { ...state, cursor },
    output: sequence.repeat(width),
  }
}

// Completes only the command word (no argument completion). A unique match
// gets a trailing space; ambiguous matches extend to the shared prefix or list.
function completeCommand(state: TerminalShellState, username: string) {
  if (state.buffer.includes(" ")) {
    return { state, output: "" }
  }
  const matches = COMMAND_NAMES.filter((name) => name.startsWith(state.buffer))
  if (matches.length === 0) {
    return { state, output: "" }
  }
  if (matches.length === 1) {
    const buffer = `${matches[0]} `
    const next = { ...state, buffer, cursor: buffer.length }
    return { state: next, output: redrawLine(next, username) }
  }
  const common = commonPrefix(matches)
  if (common.length > state.buffer.length) {
    const next = { ...state, buffer: common, cursor: common.length }
    return { state: next, output: redrawLine(next, username) }
  }
  return {
    state,
    output: `\r\n${matches.join("  ")}\r\n${redrawLine(state, username)}`,
  }
}

function commonPrefix(values: string[]) {
  let prefix = values[0] ?? ""
  for (const value of values.slice(1)) {
    while (!value.startsWith(prefix)) {
      prefix = prefix.slice(0, -1)
    }
  }
  return prefix
}

/**
 * Commits the current buffer to history, runs the command, and builds the
 * output plus the next prompt unless the command exits.
 */
function submitLine(
  state: TerminalShellState,
  context: TerminalInputContext
): TerminalInputResult {
  const commandLine = state.buffer.trim()
  // Blank submissions stay out of history and repeated identical commands are
  // collapsed; dropping the oldest entries keeps persisted state bounded.
  const history =
    commandLine && state.history.at(-1) !== commandLine
      ? [...state.history, commandLine].slice(-HISTORY_LIMIT)
      : state.history
  const clearedState: TerminalShellState = {
    ...state,
    buffer: "",
    cursor: 0,
    history,
    historyIndex: null,
    draft: "",
  }
  const effects: TerminalEffect[] = []

  if (!commandLine) {
    return {
      state: clearedState,
      output: `\r\n${renderPromptLine(clearedState, context.username)}`,
      effects,
    }
  }

  const result = runCommand(commandLine, { ...state, history }, context)
  effects.push(...result.effects)
  const nextState: TerminalShellState = {
    ...clearedState,
    cwd: result.cwd ?? clearedState.cwd,
  }
  let output = "\r\n"
  if (result.clear) {
    output += CLEAR_SCREEN
  }
  if (result.lines.length > 0) {
    output += formatLines(result.lines)
  }
  if (!result.exit) {
    output += renderPromptLine(nextState, context.username)
  }
  return { state: nextState, output, effects }
}

function writeWarning(command: string, attempt: () => never): string {
  try {
    return attempt()
  } catch (error) {
    return red(`${command}: ${(error as ReadOnlyFileSystemError).message}`)
  }
}

function redirectTarget(tokens: string[]): string | null {
  const index = tokens.findIndex((token) => /^>>?\S*$/.test(token))
  if (index === -1) return null
  const attached = tokens[index].replace(/^>>?/, "")
  return attached || (tokens[index + 1] ?? "")
}

/** Dispatches a parsed command line to the fake shell's built-in commands. */
function runCommand(
  commandLine: string,
  state: TerminalShellState,
  context: TerminalInputContext
): CommandResult {
  const tokens = tokenizeTerminalInput(commandLine)
  const name = (tokens[0] ?? "").toLowerCase()
  const args = tokens.slice(1)
  const username = context.username
  const result = (
    lines: string[],
    extra: Partial<CommandResult> = {}
  ): CommandResult => ({
    lines,
    effects: [],
    ...extra,
  })

  const target = redirectTarget(tokens)
  if (target !== null) {
    return result([writeWarning("redirect", () => writeFile(target, ""))])
  }

  switch (name) {
    case "help":
      return result(HELP_LINES)
    case "ls": {
      const target = args[0] ?? state.cwd
      let node
      try {
        node = findNode(target, state.cwd)
      } catch (error) {
        return result([
          red(`ls: cannot access '${target}': ${(error as Error).message}`),
        ])
      }
      if (!node) {
        return result([
          red(`ls: cannot access '${target}': No such file or directory`),
        ])
      }
      if (node.kind === "file") {
        return result([target])
      }
      const entries = readdir(node.path)
      if (entries.length === 0) {
        return result([])
      }
      return result([
        entries
          .map((entry) =>
            entry.kind === "directory" ? cyan(`${entry.name}/`) : entry.name
          )
          .join("  "),
      ])
    }
    case "cd": {
      const target = args[0] ?? "~"
      let node
      try {
        node = findNode(target, state.cwd)
      } catch (error) {
        return result([red(`cd: ${target}: ${(error as Error).message}`)])
      }
      if (!node) {
        return result([red(`cd: ${target}: No such file or directory`)])
      }
      if (node.kind !== "directory") {
        return result([red(`cd: ${target}: Not a directory`)])
      }
      return result([], { cwd: node.path })
    }
    case "cat": {
      const target = args[0]
      if (!target) {
        return result([red("cat: missing file operand")])
      }
      let node
      try {
        node = findNode(target, state.cwd)
      } catch (error) {
        return result([red(`cat: ${target}: ${(error as Error).message}`)])
      }
      if (!node) {
        return result([red(`cat: ${target}: No such file or directory`)])
      }
      if (node.kind !== "file") {
        return result([red(`cat: ${target}: Is a directory`)])
      }
      if (node.content.source === "asset") {
        return result([
          yellow(
            `cat: ${target}: cannot display ${node.format} file (${node.mime})`
          ),
        ])
      }
      return result(splitFileLines(readFile(node.path)))
    }
    case "mkdir":
    case "touch":
    case "rm":
    case "mv":
    case "cp": {
      const first = args[0] ?? ""
      const second = args[1] ?? ""
      const warning =
        name === "mkdir"
          ? writeWarning("mkdir", () => mkdir(first))
          : name === "touch"
            ? writeWarning("touch", () => createFile(first))
            : name === "rm"
              ? writeWarning("rm", () => deletePath(first))
              : name === "mv"
                ? writeWarning("mv", () => movePath(first, second))
                : writeWarning("cp", () => copyPath(first, second))
      return result([warning])
    }
    case "skills": {
      const option = args[0]?.toLowerCase() ?? "--list"
      if (option === "--list") {
        return result(buildSkillsOutput(SKILL_CATEGORIES))
      }
      if (option === "--json") {
        return result(splitFileLines(SKILL_FILE_BY_PATH["skills.json"].content))
      }
      if (option === "--category") {
        const id = args[1]?.toLowerCase()
        if (!id) {
          return result([
            red("skills: --category requires an id"),
            SKILLS_USAGE,
          ])
        }
        const category = SKILL_CATEGORIES.find((entry) => entry.id === id)
        if (!category) {
          return result([
            red(`skills: unknown category '${args[1]}'`),
            SKILLS_USAGE,
          ])
        }
        return result(buildSkillsOutput([category]))
      }
      return result([red(`skills: unknown option '${args[0]}'`), SKILLS_USAGE])
    }
    case "spectrum": {
      if (args.length > 0) {
        return result([
          red(`spectrum: unexpected argument '${args[0]}'`),
          "usage: spectrum",
        ])
      }
      return result([], {
        effects: [{ type: "launchTui", id: "spectrum" }],
      })
    }
    case "whoami":
      return result([username])
    case "hostname":
      return result([MACHINE.hostname])
    case "pwd":
      return result([state.cwd])
    case "date": {
      const now = context.now ?? new Date()
      // Render the UTC fields through local formatters so UTC stays stable
      // while the time format follows the OS preference.
      const utcWallClock = new Date(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate(),
        now.getUTCHours(),
        now.getUTCMinutes(),
        now.getUTCSeconds()
      )
      const formatted = `${formatDate(
        utcWallClock,
        context.dateFormat
      )} ${formatClockTime(utcWallClock, context.timeFormat ?? "24h", {
        seconds: context.showSeconds ?? true,
      })} UTC`
      return result([formatted])
    }
    case "echo":
      return result([args.join(" ")])
    case "neofetch":
      return result(buildNeofetch(username, context))
    case "theme": {
      const mode = args[0]?.toLowerCase() ?? ""
      if (mode !== "light" && mode !== "dark") {
        return result(["usage: theme [light|dark]"])
      }
      return result([`Theme set to ${mode}.`], {
        effects: [{ type: "setTheme", theme: mode }],
      })
    }
    case "open": {
      const arg = args[0] ?? ""
      const app = arg.toLowerCase()
      if (OPENABLE_APPS.includes(app as AppId)) {
        return result([`Opening ${app}...`], {
          effects: [{ type: "openApp", appId: app as AppId }],
        })
      }
      let node = null
      if (arg) {
        try {
          node = findNode(arg, state.cwd)
        } catch {
          node = null
        }
      }
      if (node?.kind === "file") {
        return result([`Opening ${arg}...`], {
          effects: [{ type: "openFile", path: node.path }],
        })
      }
      if (node?.kind === "directory") {
        return result([red(`open: '${arg}' is a directory`)])
      }
      return result([
        red(`open: unknown app '${arg || "?"}'`),
        "Try finder, browser, code, library, mail, or music.",
      ])
    }
    case "history":
      return result(
        state.history.length === 0
          ? ["No commands yet."]
          : state.history.map(
              (entry, index) =>
                `${dim(String(index + 1).padStart(3, " "))}  ${entry}`
            )
      )
    case "clear":
      return result([], { clear: true })
    case "exit":
      return result(["logout"], {
        effects: [{ type: "closeWindow" }],
        exit: true,
      })
    case "sudo":
      if (
        args[0]?.toLowerCase() === "rm" ||
        args.join(" ").includes("rm -rf")
      ) {
        return result([
          yellow("nice try. This filesystem is read-only and imaginary."),
        ])
      }
      return result([
        red(
          `sudo: ${username} is not in the sudoers file. This incident will be reported.`
        ),
      ])
    case "coffee":
      return result(["brew: 3 cups ready. Status: caffeinated."])
    case "fortune": {
      const now = context.now ?? new Date()
      const index = Math.floor(now.getTime() / 1000) % FORTUNES.length
      return result([magenta(FORTUNES[index])])
    }
    default:
      return result([red(`command not found: ${name}. Type 'help'.`)])
  }
}

function formatLines(lines: string[]) {
  return lines.map((line) => `${line}\r\n`).join("")
}

/** Clears the current row and repaints the prompt and edited buffer in place. */
function redrawLine(state: TerminalShellState, username: string) {
  return `\r\x1b[2K${renderPromptLine(state, username)}`
}

function formatPromptPath(cwd: string) {
  if (cwd === HOME_PATH) return "~"
  if (cwd.startsWith(`${HOME_PATH}/`)) return `~${cwd.slice(HOME_PATH.length)}`
  return cwd
}

// The machine prompt carries the primary user's name; swap in the active
// username while preserving the configured user:path$ shape.
function renderPrompt(username: string, cwd: string = HOME_PATH) {
  const configured = MACHINE.shell.prompt
  const prompt = configured.startsWith(USER.username)
    ? `${username}${configured.slice(USER.username.length)}`
    : configured
  const separator = prompt.indexOf(":")
  const head = separator === -1 ? prompt : prompt.slice(0, separator)
  const tail = separator === -1 ? "" : prompt.slice(separator + 1)
  if (!tail) {
    return `${bold(green(head))} `
  }
  const endsWithDollar = tail.endsWith("$")
  const path = formatPromptPath(cwd)
  return `${bold(green(head))}:${bold(cyan(path))}${endsWithDollar ? "$" : ""} `
}

// Renders prompt + buffer as one string, then moves the cursor left from the
// end so the visual caret matches state.cursor (which may sit mid-buffer).
function renderPromptLine(state: TerminalShellState, username: string) {
  const moveLeftWidth =
    state.buffer.length > state.cursor
      ? stringWidth(state.buffer.slice(state.cursor))
      : 0
  const moveLeft = moveLeftWidth > 0 ? `\x1b[${moveLeftWidth}D` : ""
  return `${renderPrompt(username, state.cwd)}${state.buffer}${moveLeft}`
}
