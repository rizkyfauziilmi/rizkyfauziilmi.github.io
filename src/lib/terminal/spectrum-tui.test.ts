import stringWidth from "string-width"

import { SPECTRUM_BASELINE } from "@/lib/music/spectrum-meter"
import {
  isSpectrumTuiExitKey,
  parseSpectrumTuiInput,
  parseSpectrumTuiInputs,
  renderSpectrumTui,
  renderSpectrumTuiFrame,
  SPECTRUM_TUI_MIN_COLS,
  SPECTRUM_TUI_MIN_ROWS,
  spectrumTuiBarCount,
  type SpectrumTuiView,
} from "@/lib/terminal/spectrum-tui"

const ESC = String.fromCharCode(27)
const ANSI_PATTERN = new RegExp(`${ESC}\\[[0-9;?]*[A-Za-z]`, "g")

function stripAnsi(value: string): string {
  return value.replace(ANSI_PATTERN, "")
}

function visibleWidth(value: string): number {
  return stripAnsi(value).length
}

function view(overrides: Partial<SpectrumTuiView> = {}): SpectrumTuiView {
  return {
    cols: 80,
    rows: 24,
    levels: Array.from({ length: 39 }, () => SPECTRUM_BASELINE),
    status: "playing",
    trackTitle: "Midnight Study",
    trackArtist: "HoliznaCC0",
    timeLabel: "0:42 / 2:15",
    ...overrides,
  }
}

describe("spectrum TUI", () => {
  it("parses exit keys without treating escape sequences as Escape", () => {
    for (const key of ["q", "Q", "\x03", "\x1b"]) {
      expect(isSpectrumTuiExitKey(key)).toBe(true)
      expect(parseSpectrumTuiInput(key)).toBe("exit")
    }
    for (const key of ["\x1b[A", "\x1b[D", "x", "quit", "", "\r"]) {
      expect(isSpectrumTuiExitKey(key)).toBe(false)
    }
  })

  it("maps media control keys and ignores unknown input", () => {
    const cases: Array<[string, string]> = [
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
    ]
    for (const [key, action] of cases) {
      expect(parseSpectrumTuiInput(key)).toBe(action)
    }
    for (const key of ["x", "\x1b[Z", "", "quit", "constructor"]) {
      expect(parseSpectrumTuiInput(key)).toBeNull()
    }
  })

  it("maps every recognized key in a combined input chunk", () => {
    expect(parseSpectrumTuiInputs("ns")).toEqual(["next", "toggle-shuffle"])
    expect(parseSpectrumTuiInputs("\x1b[A\x1b[B q")).toEqual([
      "volume-up",
      "volume-down",
      "toggle-play",
      "exit",
    ])
    expect(parseSpectrumTuiInputs("quit")).toEqual([])
    expect(parseSpectrumTuiInputs("\x1b[Zq")).toEqual([])
    expect(parseSpectrumTuiInput("ns")).toBe("toggle-shuffle")
    expect(parseSpectrumTuiInput("nq")).toBe("exit")
    expect(parseSpectrumTuiInputs("")).toEqual([])
  })

  it("sizes bars to fill the terminal width", () => {
    expect(spectrumTuiBarCount(36)).toBe(17)
    expect(spectrumTuiBarCount(80)).toBe(39)
    expect(spectrumTuiBarCount(200)).toBe(99)
    expect(spectrumTuiBarCount(0)).toBe(1)
    expect(spectrumTuiBarCount(1)).toBe(1)
  })

  it("keeps wide and emoji metadata aligned to terminal columns", () => {
    const cols = 36
    const screen = renderSpectrumTui(
      view({
        cols,
        rows: 12,
        levels: [],
        trackTitle: "日本語のトラック 🎵 とても長いタイトル",
        trackArtist: "アーティスト名",
        timeLabel: "12:34 / 56:78",
      })
    )
    expect(screen).toHaveLength(12)
    for (const row of screen) {
      expect(stringWidth(stripAnsi(row))).toBe(cols)
    }
    const trackRow = stripAnsi(screen[1])
    expect(trackRow).toContain("…")
    expect(trackRow).toContain("12:34 / 56:78")
    expect(trackRow.startsWith("日本語")).toBe(true)
  })

  it("stretches the chart across wide terminals", () => {
    const cols = 200
    const screen = renderSpectrumTui(view({ cols, rows: 12, levels: [] }))
    expect(screen).toHaveLength(12)
    for (const row of screen) {
      expect(visibleWidth(row)).toBe(cols)
    }
    const chartRow = stripAnsi(screen[8])
    expect(chartRow.trim()).toHaveLength(cols - 3)
    expect(chartRow.trim()).toMatch(/[▁▂▃▄▅▆▇█]/)
    expect(chartRow.startsWith(" ")).toBe(true)
    expect(chartRow.endsWith("  ")).toBe(true)
  })

  it("shows a centered resize message when the terminal is too small", () => {
    const cols = 30
    const rows = 9
    const screen = renderSpectrumTui(view({ cols, rows, levels: [] }))
    expect(screen).toHaveLength(rows)
    for (const row of screen) {
      expect(visibleWidth(row)).toBe(cols)
    }
    const plain = stripAnsi(screen.join("\n"))
    expect(plain).toContain("Terminal too small")
    expect(plain).toContain(
      `${cols}x${rows} - need ${SPECTRUM_TUI_MIN_COLS}x${SPECTRUM_TUI_MIN_ROWS}`
    )
    expect(plain).toContain("q quit")
    expect(stripAnsi(screen[3])).toContain("Terminal too small")

    // Degenerate sizes still produce the requested number of rows.
    expect(renderSpectrumTui(view({ cols: 0, rows: 0 }))).toEqual([])
    expect(renderSpectrumTui(view({ cols: 0, rows: 3 }))).toEqual(["", "", ""])
    const tiny = renderSpectrumTui(view({ cols: 4, rows: 1 }))
    expect(tiny).toHaveLength(1)
    expect(visibleWidth(tiny[0])).toBe(4)
    const singleColumn = renderSpectrumTui(view({ cols: 1, rows: 3 }))
    expect(singleColumn).toHaveLength(3)
    for (const row of singleColumn) {
      expect(visibleWidth(row)).toBe(1)
    }
  })

  it("renders header, track metadata, baseline chart, and footer at full size", () => {
    const screen = renderSpectrumTui(view())
    expect(screen).toHaveLength(24)
    for (const row of screen) {
      expect(visibleWidth(row)).toBe(80)
    }
    const plain = screen.map(stripAnsi)
    expect(plain[0]).toContain("KSE AUDIO SPECTRUM")
    expect(plain[0]).toContain("PLAYING")
    expect(plain[0].startsWith("KSE AUDIO SPECTRUM")).toBe(true)
    expect(plain[0].endsWith("PLAYING")).toBe(true)
    expect(plain[1]).toContain("Midnight Study — HoliznaCC0")
    expect(plain[1]).toContain("0:42 / 2:15")
    expect(plain[2]).toBe("─".repeat(80))
    expect(plain[21]).toBe("─".repeat(80))
    expect(plain[22]).toContain("q / Esc / Ctrl+C quit")
    expect(plain[22]).toContain("20 Hz - 12 kHz")
    expect(plain[23]).toContain("Space play")
    expect(plain[23]).toContain("q quit")

    // Baseline levels fill the bottom rows and leave the top of the chart clear.
    expect(plain[3]).toBe(" ".repeat(80))
    expect(plain[20]).toContain("█")
    expect(plain[19]).toContain("█")
    expect(plain[18]).toContain("▆")
    expect(screen[20]).toContain("\x1b[32m")
    expect(screen[3]).toContain("\x1b[1;35m")
  })

  it("renders paused, idle, reduced-motion, and partial-level states", () => {
    const paused = renderSpectrumTui(view({ status: "paused" }))
    expect(stripAnsi(paused[0])).toContain("PAUSED")
    expect(paused[0]).toContain("\x1b[33m")

    const idle = renderSpectrumTui(
      view({
        status: "idle",
        trackTitle: undefined,
        trackArtist: undefined,
        timeLabel: undefined,
      })
    )
    expect(stripAnsi(idle[0])).toContain("IDLE")
    expect(stripAnsi(idle[1])).toContain(
      "No audio playing — press Space to play or open Music."
    )
    expect(stripAnsi(idle[22])).toContain("waiting for Music playback")

    const reduced = renderSpectrumTui(
      view({ status: "reduced", timeLabel: undefined })
    )
    expect(stripAnsi(reduced[0])).toContain("STATIC")
    expect(stripAnsi(reduced[22])).toContain(
      "Reduced motion: live spectrum off"
    )
    expect(stripAnsi(reduced[22])).toContain("20 Hz - 12 kHz")
    expect(stripAnsi(reduced[23])).toContain("q quit")

    const full = renderSpectrumTui(
      view({
        cols: 36,
        levels: [2, -1, 0.5],
        timeLabel: undefined,
      })
    )
    const fullPlain = full.map(stripAnsi)
    for (const row of fullPlain.slice(3, 18)) {
      expect(row).toContain("█")
    }
    // Columns past the supplied levels fall back to the baseline.
    expect(fullPlain[18]).toContain("▆")
  })

  it("renders loading status with a loading hint", () => {
    const loading = renderSpectrumTui(view({ status: "loading" }))
    expect(stripAnsi(loading[0])).toContain("LOADING")
    expect(loading[0]).toContain("\x1b[36m")
    expect(stripAnsi(loading[22])).toContain("Loading audio…")
    expect(stripAnsi(loading[22])).toContain("20 Hz - 12 kHz")
    for (const row of loading) {
      expect(visibleWidth(row)).toBe(80)
    }

    const compact = renderSpectrumTui(
      view({
        status: "loading",
        cols: 36,
        rows: 12,
        levels: [],
        timeLabel: undefined,
      })
    )
    expect(stripAnsi(compact[0])).toContain("LOADING")
    expect(stripAnsi(compact[10])).toContain("Loading audio…")
    expect(stripAnsi(compact[10])).toContain("20 Hz - 12 kHz")
    for (const row of compact) {
      expect(visibleWidth(row)).toBe(36)
    }
  })

  it("renders offline status, feedback notices, and offline control hints", () => {
    const offline = renderSpectrumTui(view({ status: "offline" }))
    expect(stripAnsi(offline[0])).toContain("OFFLINE")
    expect(offline[0]).toContain("\x1b[1;31m")
    expect(stripAnsi(offline[22])).toContain(
      "Wi-Fi offline — playback unavailable"
    )
    expect(stripAnsi(offline[23])).toContain(
      "Wi-Fi offline · ↑/↓ vol · r repeat · s shuffle · q quit"
    )

    const noticed = renderSpectrumTui(
      view({ status: "offline", notice: "Connect from Control Center." })
    )
    expect(stripAnsi(noticed[22])).toContain("Connect from Control Center.")

    const idleOffline = renderSpectrumTui(
      view({
        status: "offline",
        trackTitle: undefined,
        trackArtist: undefined,
        timeLabel: undefined,
      })
    )
    expect(stripAnsi(idleOffline[1])).toContain(
      "Wi-Fi offline — playback unavailable."
    )

    const medium = renderSpectrumTui(
      view({ status: "offline", cols: 64, rows: 12, levels: [] })
    )
    expect(stripAnsi(medium[11])).toContain(
      "Wi-Fi offline · ↑/↓ vol · r/s mode · q quit"
    )

    const compact = renderSpectrumTui(
      view({ status: "offline", cols: 36, rows: 12, levels: [] })
    )
    expect(stripAnsi(compact[11])).toContain("Offline · q quit")
    for (const row of compact) {
      expect(visibleWidth(row)).toBe(36)
    }
  })

  it("shows media indicators and responsive control hints", () => {
    const wide = renderSpectrumTui(
      view({ volume: 85, repeat: "full", shuffle: true })
    )
    expect(stripAnsi(wide[22])).toContain("vol 85% · repeat full · shuffle on")
    expect(stripAnsi(wide[23])).toContain(
      "Space play · n/p track · ←/→ seek · ↑/↓ vol · r repeat · s shuffle · q quit"
    )
    for (const row of wide) {
      expect(visibleWidth(row)).toBe(80)
    }

    const medium = renderSpectrumTui(view({ cols: 64, rows: 12, levels: [] }))
    expect(stripAnsi(medium[11])).toContain("r/s mode")
    for (const row of medium) {
      expect(visibleWidth(row)).toBe(64)
    }

    const compact = renderSpectrumTui(view({ cols: 36, rows: 12, levels: [] }))
    expect(stripAnsi(compact[11])).toContain("Spc play")
    expect(stripAnsi(compact[11])).toContain("q quit")
    for (const row of compact) {
      expect(visibleWidth(row)).toBe(36)
    }
  })

  it("truncates long metadata while keeping every row exactly terminal-wide", () => {
    const screen = renderSpectrumTui(
      view({
        cols: 36,
        rows: 12,
        levels: [],
        trackTitle: "A very long track title that cannot possibly fit",
        trackArtist: "An artist with an equally long name",
        timeLabel: "12:34 / 56:78",
      })
    )
    expect(screen).toHaveLength(12)
    for (const row of screen) {
      expect(visibleWidth(row)).toBe(36)
    }
    expect(stripAnsi(screen[1])).toContain("…")
    expect(stripAnsi(screen[1])).toContain("12:34 / 56:78")
  })

  it("diffs rows and forces a full repaint when requested", () => {
    const first = renderSpectrumTui(view())
    const second = [...first]
    second[0] = stripAnsi(first[0]).replace("PLAYING", "PAUSED")
    const full = renderSpectrumTuiFrame(first, null)
    expect(full).toContain("\x1b[1;1H")
    expect(full).toContain("\x1b[24;1H")
    expect(full).not.toContain("\n")

    const diff = renderSpectrumTuiFrame(second, first)
    expect(diff).toContain("\x1b[1;1H")
    expect(diff).not.toContain("\x1b[2;1H")
    expect(renderSpectrumTuiFrame(first, first)).toBe("")
  })
})
