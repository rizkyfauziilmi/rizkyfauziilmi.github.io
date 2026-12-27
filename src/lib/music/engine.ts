/** Reason text used when the media element itself fails to load a track. */
export const MUSIC_AUDIO_ERROR = "Could not load this track."

/** Callbacks fired by the audio engine for host integration. */
export type MusicEngineListeners = {
  onTimeUpdate?: (currentTime: number, duration: number | null) => void
  onEnded?: () => void
  onError?: (message: string) => void
}

/** Injectable browser dependencies used for tests and SSR-safe loading. */
export type MusicEngineOptions = {
  createAudio?: () => HTMLAudioElement
  createAudioContext?: () => AudioContext | null
}

/** Shared Web Audio context and pre-gain source node for spectrum analyzers. */
export type MusicAudioGraph = {
  context: AudioContext
  source: AudioNode
}

function defaultCreateAudioContext(): AudioContext | null {
  if (typeof AudioContext === "undefined") return null
  return new AudioContext()
}

function ignoreError(): void {}

function isFinitePositive(value: number): boolean {
  return Number.isFinite(value) && value > 0
}

/**
 * Native `<audio>` playback engine with seek retries, media event callbacks,
 * gain control, and a lazily created Web Audio graph that feeds the spectrum
 * visualizer. Falls back to direct element volume when Web Audio is missing.
 */
export class MusicEngine {
  private readonly createAudio: () => HTMLAudioElement
  private readonly createAudioContext: () => AudioContext | null
  private audio: HTMLAudioElement | null = null
  private loadedSrc: string | null = null
  private pendingSeek: number | null = null
  private gain = 1
  private listeners: MusicEngineListeners = {}
  private audioContext: AudioContext | null = null
  private audioGraphUnavailable = false
  private sourceNode: MediaElementAudioSourceNode | null = null
  private gainNode: GainNode | null = null

  constructor(options: MusicEngineOptions = {}) {
    this.createAudio = options.createAudio ?? (() => new Audio())
    this.createAudioContext =
      options.createAudioContext ?? defaultCreateAudioContext
  }

  /** Replaces callback listeners (the host clears them on unmount). */
  setListeners(listeners: MusicEngineListeners): void {
    this.listeners = listeners
  }

  /** Latest known media time, or `null` before a source has been prepared. */
  getCurrentTime(): number | null {
    if (!this.audio || !this.loadedSrc) return null
    return Number.isFinite(this.audio.currentTime)
      ? this.audio.currentTime
      : null
  }

  /** Current effective playback gain clamped to 0–1. */
  getGain(): number {
    return this.gain
  }

  /** Updates playback gain through the Web Audio graph or element volume. */
  setGain(gain: number): void {
    this.gain = Number.isFinite(gain) ? Math.min(1, Math.max(0, gain)) : 0
    if (this.gainNode) {
      this.gainNode.gain.value = this.gain
      if (this.audio) this.audio.volume = 1
    } else if (this.audio) {
      this.audio.volume = this.gain
    }
  }

  /**
   * Returns the shared pre-gain source node and context for spectrum
   * visualizers, or `null` until the Web Audio graph is created.
   */
  getAudioGraph(): MusicAudioGraph | null {
    if (!this.audioContext || !this.sourceNode) return null
    return { context: this.audioContext, source: this.sourceNode }
  }

  /** Loads `src` when needed and starts playback from `position` seconds. */
  play(src: string, position: number): Promise<void> {
    const audio = this.ensureAudio()
    this.ensureAudioGraph(audio)
    if (this.audioContext?.state === "suspended") {
      void this.audioContext.resume().catch(ignoreError)
    }
    if (this.loadedSrc !== src) {
      this.loadedSrc = src
      audio.src = src
      // The new source's readyState is stale until loadedmetadata fires, so
      // wait for metadata instead of seeking the previous element state.
      this.pendingSeek = this.sanitizeSeek(position)
    } else {
      const current = Number.isFinite(audio.currentTime) ? audio.currentTime : 0
      if (Math.abs(current - position) > 0.05) this.requestSeek(position)
    }
    try {
      return Promise.resolve(audio.play())
    } catch (error) {
      return Promise.reject(error)
    }
  }

  /** Pauses the media element if it has been created. */
  pause(): void {
    this.audio?.pause()
  }

  /** Seeks to an absolute position, waiting for metadata when necessary. */
  seekTo(position: number): void {
    this.requestSeek(position)
  }

  /** Removes listeners, stops audio, and clears sources and the audio graph. */
  dispose(): void {
    const audio = this.audio
    if (audio) {
      this.removeAudioEvents(audio)
      audio.pause()
      audio.removeAttribute("src")
    }
    try {
      this.sourceNode?.disconnect()
      this.gainNode?.disconnect()
      void this.audioContext?.close().catch(ignoreError)
    } catch {
      // Nodes may already be disconnected or the context already closed.
    }
    this.audioContext = null
    this.audioGraphUnavailable = false
    this.sourceNode = null
    this.gainNode = null
    this.audio = null
    this.loadedSrc = null
    this.pendingSeek = null
    this.listeners = {}
  }

  private ensureAudio(): HTMLAudioElement {
    if (this.audio) return this.audio
    const audio = this.createAudio()
    audio.preload = "none"
    audio.addEventListener("timeupdate", this.handleTimeUpdate)
    audio.addEventListener("loadedmetadata", this.handleLoadedMetadata)
    audio.addEventListener("durationchange", this.handleDurationChange)
    audio.addEventListener("ended", this.handleEnded)
    audio.addEventListener("error", this.handleError)
    this.audio = audio
    audio.volume = this.gain
    return audio
  }

  private ensureAudioGraph(audio: HTMLAudioElement): void {
    if (this.audioContext || this.audioGraphUnavailable) return
    let context: AudioContext | null = null
    try {
      context = this.createAudioContext()
      if (!context) {
        this.audioGraphUnavailable = true
        return
      }
      const source = context.createMediaElementSource(audio)
      const gainNode = context.createGain()
      gainNode.gain.value = this.gain
      source.connect(gainNode)
      gainNode.connect(context.destination)
      this.audioContext = context
      this.sourceNode = source
      this.gainNode = gainNode
      // Volume is controlled by the graph gain node once routed.
      audio.volume = 1
    } catch {
      try {
        void context?.close().catch(ignoreError)
      } catch {
        // Ignore cleanup failures for unsupported or already-closed contexts.
      }
      this.audioGraphUnavailable = true
    }
  }

  private removeAudioEvents(audio: HTMLAudioElement): void {
    audio.removeEventListener("timeupdate", this.handleTimeUpdate)
    audio.removeEventListener("loadedmetadata", this.handleLoadedMetadata)
    audio.removeEventListener("durationchange", this.handleDurationChange)
    audio.removeEventListener("ended", this.handleEnded)
    audio.removeEventListener("error", this.handleError)
  }

  private sanitizeSeek(position: number): number {
    return Number.isFinite(position) ? Math.max(0, position) : 0
  }

  private requestSeek(position: number): void {
    this.pendingSeek = this.sanitizeSeek(position)
    const audio = this.audio
    if (!audio || !this.loadedSrc) return
    if (audio.readyState >= 1) this.applyPendingSeek(audio)
  }

  private applyPendingSeek(audio: HTMLAudioElement): void {
    if (this.pendingSeek === null) return
    const target = this.pendingSeek
    try {
      audio.currentTime = target
      this.pendingSeek = null
    } catch {
      // Metadata may not be ready yet; retry when loadedmetadata fires.
    }
  }

  private notifyTime(audio: HTMLAudioElement): void {
    const duration = isFinitePositive(audio.duration) ? audio.duration : null
    this.listeners.onTimeUpdate?.(audio.currentTime, duration)
  }

  private readonly handleTimeUpdate = () => {
    if (this.audio) this.notifyTime(this.audio)
  }

  private readonly handleLoadedMetadata = () => {
    const audio = this.audio
    if (!audio) return
    this.applyPendingSeek(audio)
    this.notifyTime(audio)
  }

  private readonly handleDurationChange = () => {
    if (this.audio) this.notifyTime(this.audio)
  }

  private readonly handleEnded = () => {
    this.listeners.onEnded?.()
  }

  private readonly handleError = () => {
    this.listeners.onError?.(MUSIC_AUDIO_ERROR)
  }
}

/** Shared singleton engine used by the playback store and host. */
export const musicEngine = new MusicEngine()
