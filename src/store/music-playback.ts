import { create } from "zustand"

import { musicEngine } from "@/lib/music/engine"
import { getNextTrackId, getPreviousTrackId } from "@/lib/music/queue"
import { clampPosition } from "@/lib/music/state"
import { getTrack, TRACK_IDS } from "@/lib/music/tracks"
import { useMusicStore } from "@/store/music"

/** Transient playback status shown by controls, OSD, and the Music app. */
export type MusicPlaybackStatus = "paused" | "loading" | "playing" | "error"

/** User-facing error when a play request fails. */
export const MUSIC_PLAYBACK_ERROR = "Could not play this track."

type MusicPlaybackStore = {
  status: MusicPlaybackStatus
  currentTime: number
  duration: number
  error: string | null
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
      status: autoplay ? "loading" : "paused",
    })
    if (autoplay) get().play()
  }

  const stopAtEnd = () => {
    playRequest += 1
    musicEngine.pause()
    useMusicStore.getState().setPosition(0)
    set({ status: "paused", currentTime: 0, error: null })
  }

  return {
    status: "paused",
    currentTime: 0,
    duration: 0,
    error: null,

    initialize: () => {
      playRequest += 1
      set({
        ...initialPlaybackSnapshot(),
        status: "paused",
        error: null,
      })
    },

    play: () => {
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
      const track = getTrack(id)
      if (!track) return
      useMusicStore.getState().setCurrentTrack(id, 0)
      set({ currentTime: 0, duration: track.duration, error: null })
      get().play()
    },

    seek: (time) => {
      const music = useMusicStore.getState()
      const track = getTrack(music.currentId)
      if (!track) return
      const target = clampPosition(time, track.duration)
      musicEngine.seekTo(target)
      music.setPosition(target)
      set({ currentTime: target })
    },

    next: () => {
      const music = useMusicStore.getState()
      const target = getNextTrackId(music.queue, music.currentId, true)
      if (!target) {
        stopAtEnd()
        return
      }
      const status = get().status
      switchTrack(target, status === "playing" || status === "loading")
    },

    previous: () => {
      const music = useMusicStore.getState()
      const target = getPreviousTrackId(music.queue, music.currentId, true)
      const status = get().status
      if (target === music.currentId) {
        musicEngine.seekTo(0)
        music.setPosition(0)
        set({ currentTime: 0, error: null })
        return
      }
      switchTrack(target, status === "playing" || status === "loading")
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
      const music = useMusicStore.getState()
      if (music.repeat === "one") {
        music.setPosition(0)
        musicEngine.seekTo(0)
        set({ currentTime: 0 })
        get().play()
        return
      }
      const target = getNextTrackId(music.queue, music.currentId, true)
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
      })
    },
  }
})
