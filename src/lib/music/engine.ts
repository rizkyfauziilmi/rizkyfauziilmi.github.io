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

const SPECTRUM_FFT_SIZE = 128
const SPECTRUM_SMOOTHING = 0.75
// Compensate for natural spectral tilt so bass and treble bands both move.
const SPECTRUM_MIN_GAIN = 0.8
const SPECTRUM_MAX_GAIN = 1.4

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
 * gain control, and a lazily created Web Audio analyser for the spectrum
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
  private analyser: AnalyserNode | null = null
  private sourceNode: MediaElementAudioSourceNode | null = null
  private gainNode: GainNode | null = null
  private spectrumData: Uint8Array<ArrayBuffer> | null = null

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
   * Returns normalized levels (0–1) for `barCount` frequency bands from the
   * live analyser, or `null` when no Web Audio analyser is available yet.
   */
  readSpectrum(barCount = 4): number[] | null {
    const analyser = this.analyser
    if (!analyser) return null
    let spectrum = this.spectrumData
    if (!spectrum || spectrum.length !== analyser.frequencyBinCount) {
      spectrum = new Uint8Array(analyser.frequencyBinCount)
      this.spectrumData = spectrum
    }
    analyser.getByteFrequencyData(spectrum)
    const binCount = spectrum.length
    const count = Math.max(1, Math.floor(barCount))
    const levels: number[] = []
    for (let band = 0; band < count; band += 1) {
      const start = Math.floor(Math.pow(band / count, 2) * binCount)
      const end = Math.max(
        start + 1,
        Math.floor(Math.pow((band + 1) / count, 2) * binCount)
      )
      let total = 0
      let samples = 0
      for (let bin = start; bin < Math.min(end, binCount); bin += 1) {
        total += spectrum[bin] ?? 0
        samples += 1
      }
      const average = samples > 0 ? total / samples / 255 : 0
      const tilt =
        SPECTRUM_MIN_GAIN +
        (band / Math.max(1, count - 1)) *
          (SPECTRUM_MAX_GAIN - SPECTRUM_MIN_GAIN)
      levels.push(Math.min(1, average * tilt))
    }
    return levels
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
      this.pendingSeek = null
      audio.src = src
      this.requestSeek(position)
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
      this.analyser?.disconnect()
      this.gainNode?.disconnect()
      void this.audioContext?.close().catch(ignoreError)
    } catch {
      // Nodes may already be disconnected or the context already closed.
    }
    this.audioContext = null
    this.audioGraphUnavailable = false
    this.analyser = null
    this.sourceNode = null
    this.gainNode = null
    this.spectrumData = null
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
      const analyser = context.createAnalyser()
      analyser.fftSize = SPECTRUM_FFT_SIZE
      analyser.smoothingTimeConstant = SPECTRUM_SMOOTHING
      const gainNode = context.createGain()
      gainNode.gain.value = this.gain
      source.connect(analyser)
      analyser.connect(gainNode)
      gainNode.connect(context.destination)
      this.audioContext = context
      this.sourceNode = source
      this.analyser = analyser
      this.gainNode = gainNode
      this.spectrumData = new Uint8Array(analyser.frequencyBinCount)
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

  private requestSeek(position: number): void {
    const safe = Number.isFinite(position) ? Math.max(0, position) : 0
    this.pendingSeek = safe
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
