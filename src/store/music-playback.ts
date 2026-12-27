import { create } from "zustand"

import { musicEngine } from "@/lib/music/engine"
import { getNextTrackId, getPreviousTrackId } from "@/lib/music/queue"
import { clampPosition, type MusicState } from "@/lib/music/state"
import { getTrack, TRACK_IDS } from "@/lib/music/tracks"
import { isWifiConnected } from "@/lib/system/network"
import { useMusicStore } from "@/store/music"
import { useSettingsStore } from "@/store/settings"

/** Transient playback status shown by controls, OSD, and the Music app. */
export type MusicPlaybackStatus = "paused" | "loading" | "playing" | "error"

/** User-facing error when a play request fails. */
export const MUSIC_PLAYBACK_ERROR = "Could not play this track."

/** Elapsed playback seconds after which Previous restarts the current track. */
export const MUSIC_PREVIOUS_RESTART_SECONDS = 3

type MusicPlaybackStore = {
  status: MusicPlaybackStatus
  currentTime: number
  duration: number
  error: string | null
  /** Transient marker for whether the active track used its Loop 1 replay. */
  repeatOnceConsumed: boolean
  initialize: () => void
  play: () => void
  pause: () => void
  togglePlay: () => void
  playTrack: (id: string) => void
  seek: (time: number) => void
  next: () => void
  previous: () => void
  handleTimeUpdate: (currentTime: number, duration?: number | null) => void
  handleEnded: () => void
  handleEngineError: (message: string) => void
  persistPosition: () => void
  stopAndReset: () => void
}

/** Monotonic token so stale play() resolutions cannot overwrite newer state. */
let playRequest = 0

/** Music needs Wi-Fi; playback actions are no-ops while disconnected. */
function canPlayMusic(): boolean {
  return isWifiConnected(useSettingsStore.getState())
}

function initialPlaybackSnapshot() {
  const music = useMusicStore.getState()
  const track = getTrack(music.currentId)
  return {
    currentTime: clampPosition(music.position, track?.duration ?? 0),
    duration: track?.duration ?? 0,
  }
}

/**
 * Transient playback state and transport actions. Never persisted, so
 * high-frequency time updates do not write to localStorage; the persisted
 * position in the music store is saved on pause/seek/track changes and on a
 * throttled interval from the playback host.
 */
export const useMusicPlaybackStore = create<MusicPlaybackStore>()((
  set,
  get
) => {
  const switchTrack = (trackId: string, autoplay: boolean) => {
    const track = getTrack(trackId)
    if (!track) return
    useMusicStore.getState().setCurrentTrack(trackId, 0)
    playRequest += 1
    set({
      currentTime: 0,
      duration: track.duration,
      error: null,
      repeatOnceConsumed: false,
      status: autoplay ? "loading" : "paused",
    })
    if (autoplay) get().play()
  }

  const stopAtEnd = () => {
    playRequest += 1
    musicEngine.pause()
    useMusicStore.getState().setPosition(0)
    set({
      status: "paused",
      currentTime: 0,
      error: null,
      repeatOnceConsumed: false,
    })
  }

  const restartCurrent = () => {
    const music = useMusicStore.getState()
    if (!getTrack(music.currentId)) return
    musicEngine.seekTo(0)
    music.setPosition(0)
    set({ currentTime: 0, error: null })
    const status = get().status
    if (status !== "playing" && status !== "loading") get().play()
  }

  /**
   * Resolves the next track for the queue. Wrapping while shuffled starts a
   * fresh shuffled cycle so the order changes and the finished track does not
   * immediately repeat.
   */
  const resolveNextTrack = (music: MusicState): string | null => {
    const index = music.queue.indexOf(music.currentId)
    const atEnd = index >= 0 && index === music.queue.length - 1
    if (music.shuffle && atEnd) {
      useMusicStore.getState().reshuffleQueueForNextCycle()
      return useMusicStore.getState().queue[0] ?? null
    }
    return getNextTrackId(music.queue, music.currentId)
  }

  const replayCurrent = () => {
    const music = useMusicStore.getState()
    musicEngine.seekTo(0)
    music.setPosition(0)
    set({ currentTime: 0, error: null })
    get().play()
  }

  return {
    status: "paused",
    currentTime: 0,
    duration: 0,
    error: null,
    repeatOnceConsumed: false,

    initialize: () => {
      playRequest += 1
      set({
        ...initialPlaybackSnapshot(),
        status: "paused",
        error: null,
        repeatOnceConsumed: false,
      })
    },

    play: () => {
      if (!canPlayMusic()) return
      const music = useMusicStore.getState()
      const track = getTrack(music.currentId)
      if (!track) return
      music.activate()
      const request = ++playRequest
      let start = clampPosition(music.position, track.duration)
      if (start >= track.duration) {
        start = 0
        music.setPosition(0)
      }
      set({
        status: "loading",
        error: null,
        currentTime: start,
        duration: track.duration,
      })
      let attempt: Promise<void>
      try {
        attempt = musicEngine.play(track.src, start)
      } catch {
        attempt = Promise.reject(new Error(MUSIC_PLAYBACK_ERROR))
      }
      void Promise.resolve(attempt)
        .then(() => {
          if (request !== playRequest) return
          set({ status: "playing", error: null })
        })
        .catch(() => {
          if (request !== playRequest) return
          set({ status: "error", error: MUSIC_PLAYBACK_ERROR })
        })
    },

    pause: () => {
      playRequest += 1
      musicEngine.pause()
      const music = useMusicStore.getState()
      const track = getTrack(music.currentId)
      const engineTime = musicEngine.getCurrentTime()
      const position = clampPosition(
        engineTime ?? get().currentTime,
        track?.duration ?? 0
      )
      music.setPosition(position)
      set({ status: "paused", currentTime: position })
    },

    togglePlay: () => {
      if (get().status === "playing" || get().status === "loading") {
        get().pause()
      } else {
        get().play()
      }
    },

    playTrack: (id) => {
      if (!canPlayMusic()) return
      const track = getTrack(id)
      if (!track) return
      useMusicStore.getState().setCurrentTrack(id, 0)
      set({ currentTime: 0, duration: track.duration, error: null })
      get().play()
    },

    seek: (time) => {
      if (!canPlayMusic()) return
      const music = useMusicStore.getState()
      const track = getTrack(music.currentId)
      if (!track) return
      const target = clampPosition(time, track.duration)
      musicEngine.seekTo(target)
      music.setPosition(target)
      set({ currentTime: target })
    },

    next: () => {
      if (!canPlayMusic()) return
      const music = useMusicStore.getState()
      const target = resolveNextTrack(music)
      if (!target) {
        const status = get().status
        if (status === "playing" || status === "loading") stopAtEnd()
        return
      }
      switchTrack(target, true)
    },

    previous: () => {
      if (!canPlayMusic()) return
      const music = useMusicStore.getState()
      const track = getTrack(music.currentId)
      const engineTime = musicEngine.getCurrentTime()
      const elapsed = clampPosition(
        engineTime ?? get().currentTime,
        track?.duration ?? 0
      )
      if (track && elapsed >= MUSIC_PREVIOUS_RESTART_SECONDS) {
        restartCurrent()
        return
      }
      const target = getPreviousTrackId(music.queue, music.currentId)
      if (target === music.currentId) {
        restartCurrent()
        return
      }
      switchTrack(target, true)
    },

    handleTimeUpdate: (currentTime, duration) => {
      set((state) => {
        const nextTime = Number.isFinite(currentTime)
          ? Math.max(0, currentTime)
          : state.currentTime
        const nextDuration =
          typeof duration === "number" &&
          Number.isFinite(duration) &&
          duration > 0
            ? duration
            : state.duration
        if (nextTime === state.currentTime && nextDuration === state.duration) {
          return state
        }
        return { currentTime: nextTime, duration: nextDuration }
      })
    },

    handleEnded: () => {
      if (!canPlayMusic()) {
        stopAtEnd()
        return
      }
      const music = useMusicStore.getState()
      if (music.repeat === "full") {
        if (get().repeatOnceConsumed) set({ repeatOnceConsumed: false })
        replayCurrent()
        return
      }
      if (music.repeat === "once" && !get().repeatOnceConsumed) {
        set({ repeatOnceConsumed: true })
        replayCurrent()
        return
      }
      if (get().repeatOnceConsumed) set({ repeatOnceConsumed: false })
      const target = resolveNextTrack(music)
      if (!target) {
        stopAtEnd()
        return
      }
      switchTrack(target, true)
    },

    handleEngineError: (message) => {
      playRequest += 1
      set({ status: "error", error: message })
    },

    persistPosition: () => {
      const music = useMusicStore.getState()
      const track = getTrack(music.currentId)
      if (!track) return
      const engineTime = musicEngine.getCurrentTime()
      music.setPosition(
        clampPosition(engineTime ?? get().currentTime, track.duration)
      )
    },

    stopAndReset: () => {
      playRequest += 1
      musicEngine.pause()
      useMusicStore.getState().resetPlayback()
      const firstTrack = getTrack(TRACK_IDS[0])
      set({
        status: "paused",
        currentTime: 0,
        duration: firstTrack?.duration ?? 0,
        error: null,
        repeatOnceConsumed: false,
      })
    },
  }
})

// Loop 1 replays once per repeat-mode or track selection. Reset the transient
// marker whenever external controls change either value.
let previousRepeat = useMusicStore.getState().repeat
let previousCurrentId = useMusicStore.getState().currentId
useMusicStore.subscribe((state) => {
  if (
    state.repeat === previousRepeat &&
    state.currentId === previousCurrentId
  ) {
    return
  }
  previousRepeat = state.repeat
  previousCurrentId = state.currentId
  if (useMusicPlaybackStore.getState().repeatOnceConsumed) {
    useMusicPlaybackStore.setState({ repeatOnceConsumed: false })
  }
})
