import { AudioMotionAnalyzer } from "audiomotion-analyzer"

import type { MusicAudioGraph } from "@/lib/music/engine"
import { formatMusicTime } from "@/lib/music/format"
import type { RepeatMode } from "@/lib/music/queue"
import {
  resampleSpectrumBars,
  SPECTRUM_MAX_DECIBELS,
  SPECTRUM_MAX_FREQ,
  SPECTRUM_MIN_DECIBELS,
  SPECTRUM_MIN_FREQ,
} from "@/lib/music/spectrum"
import {
  advanceSpectrumMeter,
  baselineSpectrumLevels,
  createSpectrumMeter,
  resetSpectrumMeter,
  type SpectrumMeterState,
} from "@/lib/music/spectrum-meter"
import { spectrumGainScale } from "@/lib/music/volume"
import {
  parseSpectrumTuiInput,
  renderSpectrumTui,
  renderSpectrumTuiFrame,
  SPECTRUM_TUI_ENTER,
  SPECTRUM_TUI_LEAVE,
  SPECTRUM_TUI_OFFLINE_MESSAGE,
  spectrumTuiBarCount,
  type SpectrumTuiControl,
  type SpectrumTuiStatus,
} from "@/lib/terminal/spectrum-tui"

export type SpectrumTuiPlaybackStatus =
  "paused" | "loading" | "playing" | "error"

/** Music snapshot consumed by the spectrum TUI. */
export type SpectrumTuiMusic = {
  active: boolean
  wifiConnected: boolean
  status: SpectrumTuiPlaybackStatus
  currentTime: number
  duration: number
  playerVolume: number
  repeat: RepeatMode
  shuffle: boolean
  track: {
    title: string
    artist: string
    duration: number
  } | null
}

/** Injectable host bindings for the terminal spectrum TUI. */
export type SpectrumTuiSessionOptions = {
  write: (data: string, callback?: () => void) => void
  getSize: () => { cols: number; rows: number }
  getAudioGraph: () => MusicAudioGraph | null
  getGain: () => number
  getMusic: () => SpectrumTuiMusic
  isReducedMotion: () => boolean
  subscribe: (listener: () => void) => () => void
  onControl: (control: SpectrumTuiControl) => void
  onExit: () => void
}

type PendingFrame = {
  rows: string[]
  full: boolean
}

const OFFLINE_BLOCKED_CONTROLS = new Set<SpectrumTuiControl>([
  "toggle-play",
  "next",
  "previous",
  "seek-backward",
  "seek-forward",
])

function sameGraph(a: MusicAudioGraph, b: MusicAudioGraph): boolean {
  return a.context === b.context && a.source === b.source
}

/**
 * Owns one terminal TUI instance: routes keys, renders spectrum frames with
 * xterm write backpressure, attaches audioMotion to the shared Music graph,
 * and tears everything down on exit or unmount.
 */
export class SpectrumTuiSession {
  private readonly options: SpectrumTuiSessionOptions
  private active = false
  private reduced = false
  private analyzer: AudioMotionAnalyzer | null = null
  private attachedGraph: MusicAudioGraph | null = null
  private failedGraph: MusicAudioGraph | null = null
  private unsubscribe: (() => void) | null = null
  private meter: SpectrumMeterState = []
  private barCount = 0
  private levels: number[] = []
  private lastWrittenRows: string[] | null = null
  private inFlight = false
  private inFlightRows: string[] | null = null
  private pending: PendingFrame | null = null
  private notice: string | null = null
  private writeToken = 0

  constructor(options: SpectrumTuiSessionOptions) {
    this.options = options
  }

  /** Enters the alternate screen and starts syncing with Music and audio. */
  start(): void {
    if (this.active) return
    this.active = true
    this.writeToken += 1
    this.lastWrittenRows = null
    this.inFlight = false
    this.inFlightRows = null
    this.pending = null
    this.notice = null
    this.options.write(SPECTRUM_TUI_ENTER)
    this.unsubscribe = this.options.subscribe(() => this.sync())
    this.sync()
  }

  /** Handles raw terminal input while the TUI is active. */
  handleInput(data: string): void {
    if (!this.active) return
    const action = parseSpectrumTuiInput(data)
    if (!action) return
    if (action === "exit") {
      this.exit()
      return
    }
    if (
      !this.options.getMusic().wifiConnected &&
      OFFLINE_BLOCKED_CONTROLS.has(action)
    ) {
      this.notice = SPECTRUM_TUI_OFFLINE_MESSAGE
      this.queueRender()
      return
    }
    this.options.onControl(action)
  }

  /** Reflows bars and repaints after the xterm viewport changes size. */
  resize(): void {
    if (!this.active) return
    const count = spectrumTuiBarCount(this.options.getSize().cols)
    if (count !== this.barCount) {
      this.barCount = count
      this.meter = createSpectrumMeter(count)
      this.levels = baselineSpectrumLevels(count)
    }
    this.queueRender(true)
  }

  /** Restores the normal screen and releases audio/subscriptions. */
  exit(): void {
    if (!this.active) return
    this.stop()
    this.options.write(SPECTRUM_TUI_LEAVE)
    this.options.onExit()
  }

  /** Releases resources when the terminal unmounts without writing output. */
  dispose(): void {
    if (!this.active) return
    this.stop()
  }

  private stop(): void {
    this.active = false
    this.writeToken += 1
    this.unsubscribe?.()
    this.unsubscribe = null
    this.destroyAnalyzer()
    this.pending = null
    this.inFlight = false
    this.inFlightRows = null
  }

  private destroyAnalyzer(): void {
    this.analyzer?.destroy()
    this.analyzer = null
    this.attachedGraph = null
  }

  private sync(): void {
    const count = spectrumTuiBarCount(this.options.getSize().cols)
    if (count !== this.barCount) {
      this.barCount = count
      this.meter = createSpectrumMeter(count)
      this.levels = baselineSpectrumLevels(count)
    }

    this.reduced = this.options.isReducedMotion()
    const music = this.options.getMusic()
    if (music.wifiConnected) this.notice = null
    const shouldAnalyze =
      !this.reduced &&
      music.wifiConnected &&
      music.active &&
      music.track !== null
    const graph = shouldAnalyze ? this.options.getAudioGraph() : null
    this.syncAnalyzer(graph)

    if (!this.analyzer) {
      resetSpectrumMeter(this.meter)
      this.levels = baselineSpectrumLevels(this.barCount)
    }
    this.queueRender()
  }

  private syncAnalyzer(graph: MusicAudioGraph | null): void {
    if (
      this.analyzer &&
      this.attachedGraph &&
      graph &&
      sameGraph(this.attachedGraph, graph)
    ) {
      return
    }
    if (this.analyzer) this.destroyAnalyzer()
    if (!graph) {
      this.failedGraph = null
      return
    }
    if (this.failedGraph && sameGraph(this.failedGraph, graph)) return

    try {
      this.analyzer = new AudioMotionAnalyzer({
        audioCtx: graph.context,
        source: graph.source,
        connectSpeakers: false,
        start: true,
        useCanvas: false,
        mode: 4,
        frequencyScale: "log",
        minFreq: SPECTRUM_MIN_FREQ,
        maxFreq: SPECTRUM_MAX_FREQ,
        smoothing: 0.6,
        fftSize: 2048,
        minDecibels: SPECTRUM_MIN_DECIBELS,
        maxDecibels: SPECTRUM_MAX_DECIBELS,
        maxFPS: 30,
        width: 64,
        height: 64,
        onCanvasDraw: (instance) => {
          this.drawFrame(instance)
        },
      })
      this.attachedGraph = graph
      this.failedGraph = null
    } catch {
      this.analyzer = null
      this.attachedGraph = null
      this.failedGraph = graph
    }
  }

  private drawFrame(instance: AudioMotionAnalyzer): void {
    if (!this.active || instance !== this.analyzer) return
    const count = this.barCount
    const raw = resampleSpectrumBars(instance.getBars(), count)
    if (!raw) {
      resetSpectrumMeter(this.meter)
      this.levels = baselineSpectrumLevels(count)
      this.queueRender()
      return
    }
    const music = this.options.getMusic()
    const playing = music.active && music.status === "playing"
    const targets = playing ? raw : raw.map(() => 0)
    this.levels = advanceSpectrumMeter(
      this.meter,
      targets,
      spectrumGainScale(this.options.getGain())
    )
    this.queueRender()
  }

  private currentStatus(music: SpectrumTuiMusic): SpectrumTuiStatus {
    if (!music.wifiConnected) return "offline"
    if (music.active && music.track && music.status === "loading") {
      return "loading"
    }
    if (this.reduced) return "reduced"
    if (!this.analyzer || !music.active || !music.track) return "idle"
    if (music.status === "playing") return "playing"
    if (music.status === "paused") return "paused"
    return "idle"
  }

  private buildRows(): string[] {
    const { cols, rows } = this.options.getSize()
    const music = this.options.getMusic()
    const status = this.currentStatus(music)
    const offline = status === "offline"
    const hasAudio = this.analyzer !== null || this.reduced
    const track =
      music.active &&
      (hasAudio || status === "loading" || (offline && music.track !== null))
        ? music.track
        : null
    const duration =
      music.duration > 0 ? music.duration : (track?.duration ?? 0)
    const currentTime = Math.min(Math.max(0, music.currentTime), duration)
    const timeLabel =
      track && duration > 0
        ? `${formatMusicTime(currentTime)} / ${formatMusicTime(duration)}`
        : undefined
    return renderSpectrumTui({
      cols,
      rows,
      levels: this.levels,
      status,
      trackTitle: track?.title,
      trackArtist: track?.artist,
      timeLabel,
      volume: music.playerVolume,
      repeat: music.repeat,
      shuffle: music.shuffle,
      notice: offline ? (this.notice ?? undefined) : undefined,
    })
  }

  private queueRender(full = false): void {
    const rows = this.buildRows()
    if (this.inFlight) {
      this.pending = {
        rows,
        full: full || (this.pending?.full ?? false),
      }
      return
    }
    this.sendFrame(rows, full)
  }

  private sendFrame(rows: string[], full: boolean): void {
    const frame = renderSpectrumTuiFrame(
      rows,
      full ? null : this.lastWrittenRows
    )
    if (!frame) return
    this.inFlight = true
    this.inFlightRows = rows
    const output = full ? `\x1b[2J${frame}` : frame
    const token = this.writeToken
    this.options.write(output, () => {
      if (token === this.writeToken) this.handleWritten()
    })
  }

  private handleWritten(): void {
    this.lastWrittenRows = this.inFlightRows
    this.inFlight = false
    this.inFlightRows = null
    if (!this.pending) return
    const pending = this.pending
    this.pending = null
    this.sendFrame(pending.rows, pending.full)
  }
}
