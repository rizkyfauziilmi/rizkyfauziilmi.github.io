import { SPECTRUM_BASELINE } from "@/lib/music/spectrum-meter"

/** Enters xterm's alternate screen buffer with the cursor hidden. */
export const SPECTRUM_TUI_ENTER = "\x1b[?1049h\x1b[?25l\x1b[2J\x1b[H"
/** Restores colors, cursor visibility, and the normal screen buffer. */
export const SPECTRUM_TUI_LEAVE = "\x1b[0m\x1b[?25h\x1b[?1049l"
export const SPECTRUM_TUI_MIN_COLS = 36
export const SPECTRUM_TUI_MIN_ROWS = 12

const RESET = "\x1b[0m"
const MAX_BARS = 48
const BLOCKS = [" ", "▁", "▂", "▃", "▄", "▅", "▆", "▇", "█"]
const STATUS_LABELS = {
  playing: "PLAYING",
  paused: "PAUSED",
  idle: "IDLE",
  reduced: "STATIC",
} as const
const STATUS_COLORS = {
  playing: "32",
  paused: "33",
  idle: "2",
  reduced: "2",
} as const

export type SpectrumTuiStatus = keyof typeof STATUS_LABELS

export type SpectrumTuiView = {
  cols: number
  rows: number
  /** Bar heights from 0 to 1, already scaled to the visual baseline. */
  levels: ReadonlyArray<number>
  status: SpectrumTuiStatus
  trackTitle?: string
  trackArtist?: string
  timeLabel?: string
}

const tone = (code: string, text: string) => `\x1b[${code}m${text}${RESET}`

function clampLevel(value: number): number {
  return Math.min(1, Math.max(0, value))
}

function truncate(text: string, width: number): string {
  if (width <= 0) return ""
  if (text.length <= width) return text
  return `${text.slice(0, Math.max(0, width - 1))}…`
}

function styledPair(
  cols: number,
  left: string,
  leftTone: string,
  right: string,
  rightTone: string
): string {
  const rightText = truncate(right, cols)
  const reserve = rightText.length > 0 ? rightText.length + 1 : 0
  const leftText = truncate(left, Math.max(0, cols - reserve))
  const gap = " ".repeat(cols - leftText.length - rightText.length)
  return `${tone(leftTone, leftText)}${gap}${tone(rightTone, rightText)}`
}

/** Number of one-cell bars (with one-cell gaps) that fit in the terminal. */
export function spectrumTuiBarCount(cols: number): number {
  return Math.max(1, Math.min(MAX_BARS, Math.floor((cols - 1) / 2)))
}

/** Whether a raw xterm input chunk should close the spectrum TUI. */
export function isSpectrumTuiExitKey(data: string): boolean {
  return data === "q" || data === "Q" || data === "\x03" || data === "\x1b"
}

function centerText(text: string, cols: number): string {
  const clipped = truncate(text, cols)
  const left = Math.floor((cols - clipped.length) / 2)
  return `${" ".repeat(left)}${clipped}${" ".repeat(cols - clipped.length - left)}`
}

function renderTooSmall(cols: number, rows: number): string[] {
  const lines = [
    { text: "Terminal too small", code: "1;33" },
    {
      text: `${cols}x${rows} - need ${SPECTRUM_TUI_MIN_COLS}x${SPECTRUM_TUI_MIN_ROWS}`,
      code: "2",
    },
    { text: "q quit", code: "2" },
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
  const used = content.length
  const left = Math.max(0, Math.floor((cols - used) / 2))
  const right = Math.max(0, cols - left - used)
  return `${" ".repeat(left)}${tone(
    chartTone(rowFromBottom, chartHeight),
    content
  )}${" ".repeat(right)}`
}

function footerHint(view: SpectrumTuiView, hasTrack: boolean): string {
  if (view.status === "reduced") {
    return "Reduced motion: live spectrum off · q quit"
  }
  if (view.status === "idle" && !hasTrack) {
    return "q quit · waiting for Music playback"
  }
  return "q / Esc / Ctrl+C quit"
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
    trackName || "No audio playing — open Music and start a track."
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
    "20 Hz - 20 kHz",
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
