import sliceAnsi from "slice-ansi"
import stringWidth from "string-width"

import type { RepeatMode } from "@/lib/music/queue"
import { SPECTRUM_RANGE_LABEL } from "@/lib/music/spectrum"
import { SPECTRUM_BASELINE } from "@/lib/music/spectrum-meter"

/** Enters xterm's alternate screen buffer with the cursor hidden. */
export const SPECTRUM_TUI_ENTER = "\x1b[?1049h\x1b[?25l\x1b[2J\x1b[H"
/** Restores colors, cursor visibility, and the normal screen buffer. */
export const SPECTRUM_TUI_LEAVE = "\x1b[0m\x1b[?25h\x1b[?1049l"
export const SPECTRUM_TUI_MIN_COLS = 36
export const SPECTRUM_TUI_MIN_ROWS = 12
/** Seconds moved by each seek key press. */
export const SPECTRUM_TUI_SEEK_STEP_SECONDS = 5
/** Player volume percentage changed by each volume key press. */
export const SPECTRUM_TUI_VOLUME_STEP = 5
/** Footer feedback when playback keys are pressed while Wi-Fi is offline. */
export const SPECTRUM_TUI_OFFLINE_MESSAGE =
  "Wi-Fi offline — connect from Control Center to play"

const RESET = "\x1b[0m"
const BLOCKS = [" ", "▁", "▂", "▃", "▄", "▅", "▆", "▇", "█"]
const STATUS_LABELS = {
  playing: "PLAYING",
  loading: "LOADING",
  paused: "PAUSED",
  idle: "IDLE",
  offline: "OFFLINE",
  reduced: "STATIC",
} as const
const STATUS_COLORS = {
  playing: "32",
  loading: "36",
  paused: "33",
  idle: "2",
  offline: "1;31",
  reduced: "2",
} as const

export type SpectrumTuiStatus = keyof typeof STATUS_LABELS

/** Media controls triggered while the spectrum TUI owns terminal input. */
export type SpectrumTuiControl =
  | "toggle-play"
  | "next"
  | "previous"
  | "seek-backward"
  | "seek-forward"
  | "volume-down"
  | "volume-up"
  | "cycle-repeat"
  | "toggle-shuffle"

/** Parsed terminal input action; `exit` restores the shell screen. */
export type SpectrumTuiAction = "exit" | SpectrumTuiControl

export type SpectrumTuiView = {
  cols: number
  rows: number
  /** Bar heights from 0 to 1, already scaled to the visual baseline. */
  levels: ReadonlyArray<number>
  status: SpectrumTuiStatus
  trackTitle?: string
  trackArtist?: string
  timeLabel?: string
  /** Player volume percentage, shown in the footer when present. */
  volume?: number
  repeat?: RepeatMode
  shuffle?: boolean
  /** One-shot offline feedback shown instead of the default offline hint. */
  notice?: string
}

const tone = (code: string, text: string) => `\x1b[${code}m${text}${RESET}`

function clampLevel(value: number): number {
  return Math.min(1, Math.max(0, value))
}

function truncate(text: string, width: number): string {
  if (width <= 0) return ""
  if (stringWidth(text) <= width) return text
  if (width === 1) return "…"
  return `${sliceAnsi(text, 0, width - 1)}…`
}

function styledPair(
  cols: number,
  left: string,
  leftTone: string,
  right: string,
  rightTone: string
): string {
  const rightText = truncate(right, cols)
  const rightWidth = stringWidth(rightText)
  const reserve = rightWidth > 0 ? rightWidth + 1 : 0
  const leftText = truncate(left, Math.max(0, cols - reserve))
  const gap = " ".repeat(
    Math.max(0, cols - stringWidth(leftText) - stringWidth(rightText))
  )
  return `${tone(leftTone, leftText)}${gap}${tone(rightTone, rightText)}`
}

/** Number of one-cell bars (with one-cell gaps) that fit in the terminal. */
export function spectrumTuiBarCount(cols: number): number {
  return Math.max(1, Math.floor((cols - 1) / 2))
}

const KEY_ACTIONS = new Map<string, SpectrumTuiAction>([
  ["q", "exit"],
  ["Q", "exit"],
  ["\x03", "exit"],
  ["\x1b", "exit"],
  [" ", "toggle-play"],
  ["n", "next"],
  ["N", "next"],
  ["p", "previous"],
  ["P", "previous"],
  ["\x1b[D", "seek-backward"],
  ["\x1bOD", "seek-backward"],
  ["\x1b[C", "seek-forward"],
  ["\x1bOC", "seek-forward"],
  ["\x1b[B", "volume-down"],
  ["\x1bOB", "volume-down"],
  ["\x1b[A", "volume-up"],
  ["\x1bOA", "volume-up"],
  ["r", "cycle-repeat"],
  ["R", "cycle-repeat"],
  ["s", "toggle-shuffle"],
  ["S", "toggle-shuffle"],
])

const ESCAPE_KEYS = [...KEY_ACTIONS.keys()]
  .filter((key) => key.length > 1)
  .sort((a, b) => b.length - a.length)
const SINGLE_KEYS = new Map(
  [...KEY_ACTIONS].filter(([key]) => key.length === 1)
)

/**
 * Maps a raw xterm input chunk to every recognized action in order. Escape
 * sequences are matched first; a chunk containing unknown input yields none.
 */
export function parseSpectrumTuiInputs(data: string): SpectrumTuiAction[] {
  if (!data) return []
  const actions: SpectrumTuiAction[] = []
  let index = 0
  while (index < data.length) {
    const rest = data.slice(index)
    const escape = ESCAPE_KEYS.find((key) => rest.startsWith(key))
    if (escape) {
      actions.push(KEY_ACTIONS.get(escape)!)
      index += escape.length
      continue
    }
    const action = SINGLE_KEYS.get(data[index])
    if (!action) return []
    actions.push(action)
    index += 1
  }
  return actions
}

/** Maps a single raw xterm input chunk to a spectrum TUI action. */
export function parseSpectrumTuiInput(data: string): SpectrumTuiAction | null {
  const actions = parseSpectrumTuiInputs(data)
  return actions.length > 0 ? actions[actions.length - 1] : null
}

/** Whether a raw xterm input chunk should close the spectrum TUI. */
export function isSpectrumTuiExitKey(data: string): boolean {
  return parseSpectrumTuiInput(data) === "exit"
}

function centerText(text: string, cols: number): string {
  const clipped = truncate(text, cols)
  const clippedWidth = stringWidth(clipped)
  const left = Math.max(0, Math.floor((cols - clippedWidth) / 2))
  return `${" ".repeat(left)}${clipped}${" ".repeat(Math.max(0, cols - clippedWidth - left))}`
}

function renderTooSmall(cols: number, rows: number): string[] {
  const lines = [
    { text: "Terminal too small", code: "1;33" },
    {
      text: `${cols}x${rows} - need ${SPECTRUM_TUI_MIN_COLS}x${SPECTRUM_TUI_MIN_ROWS}`,
      code: "2",
    },
    { text: "Space play · q quit", code: "2" },
  ]
  const screen = Array.from({ length: Math.max(0, rows) }, () =>
    " ".repeat(Math.max(0, cols))
  )
  const start = Math.max(0, Math.floor((rows - lines.length) / 2))
  lines.forEach((line, index) => {
    const row = start + index
    if (row < screen.length) {
      screen[row] = centerText(line.text, Math.max(0, cols))
      if (cols > 0) {
        screen[row] = tone(line.code, screen[row])
      }
    }
  })
  return screen
}

function chartTone(rowFromBottom: number, chartHeight: number): string {
  const ratio = rowFromBottom / (chartHeight - 1)
  if (ratio < 0.4) return "32"
  if (ratio < 0.75) return "36"
  return "1;35"
}

function renderChartRow(
  cols: number,
  barCount: number,
  levels: ReadonlyArray<number>,
  rowFromBottom: number,
  chartHeight: number
): string {
  const cells: string[] = []
  for (let index = 0; index < barCount; index += 1) {
    const level = clampLevel(levels[index] ?? SPECTRUM_BASELINE)
    const fraction = level * chartHeight - rowFromBottom
    let cell = " "
    if (fraction >= 1) {
      cell = "█"
    } else if (fraction > 0) {
      cell = BLOCKS[Math.min(7, Math.max(1, Math.ceil(fraction * 8)))]
    }
    cells.push(cell)
  }
  const content = cells.join(" ")
  const used = stringWidth(content)
  const left = Math.max(0, Math.floor((cols - used) / 2))
  const right = Math.max(0, cols - left - used)
  return `${" ".repeat(left)}${tone(
    chartTone(rowFromBottom, chartHeight),
    content
  )}${" ".repeat(right)}`
}

function footerHint(view: SpectrumTuiView, hasTrack: boolean): string {
  if (view.status === "offline") {
    return view.notice ?? "Wi-Fi offline — playback unavailable"
  }
  if (view.status === "loading") return "Loading audio…"
  if (view.status === "reduced") return "Reduced motion: live spectrum off"
  if (view.status === "idle" && !hasTrack) return "waiting for Music playback"
  const parts: string[] = []
  if (view.volume !== undefined) parts.push(`vol ${Math.round(view.volume)}%`)
  if (view.repeat !== undefined) parts.push(`repeat ${view.repeat}`)
  if (view.shuffle !== undefined) {
    parts.push(view.shuffle ? "shuffle on" : "shuffle off")
  }
  return parts.length > 0 ? parts.join(" · ") : "q / Esc / Ctrl+C quit"
}

function controlsHint(cols: number, offline: boolean): string {
  if (offline) {
    if (cols >= 80) {
      return "Wi-Fi offline · ↑/↓ vol · r repeat · s shuffle · q quit"
    }
    if (cols >= 64) return "Wi-Fi offline · ↑/↓ vol · r/s mode · q quit"
    return "Offline · q quit"
  }
  if (cols >= 80) {
    return "Space play · n/p track · ←/→ seek · ↑/↓ vol · r repeat · s shuffle · q quit"
  }
  if (cols >= 64) {
    return "Space play · n/p track · ←/→ seek · ↑/↓ vol · r/s mode · q quit"
  }
  return "Spc play · n/p · ←/→ · q quit"
}

/**
 * Renders the full spectrum TUI as styled rows (`cols` visible cells each).
 * The caller positions rows in xterm and diffs against the previous frame.
 */
export function renderSpectrumTui(view: SpectrumTuiView): string[] {
  const cols = Math.max(0, Math.floor(view.cols))
  const rows = Math.max(0, Math.floor(view.rows))
  if (cols < SPECTRUM_TUI_MIN_COLS || rows < SPECTRUM_TUI_MIN_ROWS) {
    return renderTooSmall(cols, rows)
  }

  const screen = Array.from({ length: rows }, () => " ".repeat(cols))
  const statusLabel = STATUS_LABELS[view.status]
  screen[0] = styledPair(
    cols,
    "KSE AUDIO SPECTRUM",
    "1;36",
    statusLabel,
    STATUS_COLORS[view.status]
  )

  const trackName = [view.trackTitle, view.trackArtist]
    .filter(Boolean)
    .join(" — ")
  const hasTrack = trackName.length > 0
  const trackLine =
    trackName ||
    (view.status === "offline"
      ? "Wi-Fi offline — playback unavailable."
      : "No audio playing — press Space to play or open Music.")
  const trackTone = hasTrack ? "1" : "2"
  screen[1] = styledPair(
    cols,
    trackLine,
    trackTone,
    hasTrack ? (view.timeLabel ?? "") : "",
    "2"
  )
  screen[2] = tone("2", "─".repeat(cols))

  const chartHeight = rows - 6
  const barCount = spectrumTuiBarCount(cols)
  for (let row = 0; row < chartHeight; row += 1) {
    const rowFromBottom = chartHeight - 1 - row
    screen[3 + row] = renderChartRow(
      cols,
      barCount,
      view.levels,
      rowFromBottom,
      chartHeight
    )
  }

  screen[rows - 3] = tone("2", "─".repeat(cols))
  screen[rows - 2] = styledPair(
    cols,
    footerHint(view, hasTrack),
    "2",
    SPECTRUM_RANGE_LABEL,
    "2"
  )
  screen[rows - 1] = styledPair(
    cols,
    controlsHint(cols, view.status === "offline"),
    "2",
    "",
    "2"
  )
  return screen
}

/**
 * Builds the ANSI chunk for changed rows only. Passing `null` as the previous
 * frame forces a full repaint.
 */
export function renderSpectrumTuiFrame(
  rows: ReadonlyArray<string>,
  previous: ReadonlyArray<string> | null
): string {
  let output = ""
  for (let index = 0; index < rows.length; index += 1) {
    if (previous && previous[index] === rows[index]) continue
    output += `\x1b[${index + 1};1H${rows[index]}${RESET}\x1b[K`
  }
  return output
}
