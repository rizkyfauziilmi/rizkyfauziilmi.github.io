import * as React from "react"

import { useWifiConnected } from "@/hooks/use-wifi-connected"
import { musicEngine } from "@/lib/music/engine"
import { getTrack } from "@/lib/music/tracks"
import { effectiveVolumeGain } from "@/lib/music/volume"
import { useMusicPlaybackStore } from "@/store/music-playback"
import { useMusicStore } from "@/store/music"
import { useSettingsStore } from "@/store/settings"

/** How often the engine position is persisted while playing. */
export const MUSIC_POSITION_SAVE_MS = 5000

function getMediaSession(): MediaSession | null {
  if (typeof navigator === "undefined") return null
  return "mediaSession" in navigator ? navigator.mediaSession : null
}

function setMediaAction(
  mediaSession: MediaSession,
  action: MediaSessionAction,
  handler: MediaSessionActionHandler | null
) {
  try {
    mediaSession.setActionHandler?.(action, handler)
  } catch {
    // Browsers ignore unsupported actions such as seekto on some platforms.
  }
}

function seekRelative(offset: number) {
  const playback = useMusicPlaybackStore.getState()
  playback.seek(playback.currentTime + offset)
}

/**
 * Mounts the single system-wide audio engine: wires engine events to the
 * playback store, syncs volume gain, media session controls, saves position
 * periodically and on page hide, and pauses/cleans up when the shell unmounts.
 * Renders nothing.
 */
export function MusicPlaybackHost() {
  const systemVolume = useSettingsStore((state) => state.volume)
  const playerVolume = useMusicStore((state) => state.playerVolume)
  const wifiConnected = useWifiConnected()
  const currentId = useMusicStore((state) => state.currentId)
  const status = useMusicPlaybackStore((state) => state.status)
  const currentTime = useMusicPlaybackStore((state) => state.currentTime)
  const duration = useMusicPlaybackStore((state) => state.duration)

  React.useEffect(() => {
    useMusicPlaybackStore.getState().initialize()
    musicEngine.setListeners({
      onTimeUpdate: (currentTime, duration) =>
        useMusicPlaybackStore
          .getState()
          .handleTimeUpdate(currentTime, duration),
      onEnded: () => useMusicPlaybackStore.getState().handleEnded(),
      onError: (message) =>
        useMusicPlaybackStore.getState().handleEngineError(message),
    })

    const savePosition = () =>
      useMusicPlaybackStore.getState().persistPosition()
    const interval = window.setInterval(() => {
      if (useMusicPlaybackStore.getState().status === "playing") savePosition()
    }, MUSIC_POSITION_SAVE_MS)
    window.addEventListener("pagehide", savePosition)

    return () => {
      window.clearInterval(interval)
      window.removeEventListener("pagehide", savePosition)
      useMusicPlaybackStore.getState().pause()
      musicEngine.setListeners({})
      musicEngine.dispose()
    }
  }, [])

  React.useEffect(() => {
    musicEngine.setGain(effectiveVolumeGain(systemVolume, playerVolume))
  }, [systemVolume, playerVolume])

  React.useEffect(() => {
    if (wifiConnected) return
    const playback = useMusicPlaybackStore.getState()
    if (playback.status === "playing" || playback.status === "loading") {
      playback.pause()
    }
  }, [wifiConnected])

  React.useEffect(() => {
    const mediaSession = getMediaSession()
    if (!mediaSession) return
    const handlers: Array<[MediaSessionAction, MediaSessionActionHandler]> = [
      ["play", () => useMusicPlaybackStore.getState().play()],
      ["pause", () => useMusicPlaybackStore.getState().pause()],
      ["stop", () => useMusicPlaybackStore.getState().pause()],
      ["previoustrack", () => useMusicPlaybackStore.getState().previous()],
      ["nexttrack", () => useMusicPlaybackStore.getState().next()],
      [
        "seekto",
        (details) => {
          if (typeof details.seekTime === "number") {
            useMusicPlaybackStore.getState().seek(details.seekTime)
          }
        },
      ],
      ["seekbackward", (details) => seekRelative(-(details.seekOffset ?? 10))],
      ["seekforward", (details) => seekRelative(details.seekOffset ?? 10)],
    ]
    for (const [action, handler] of handlers) {
      setMediaAction(mediaSession, action, handler)
    }
    return () => {
      for (const [action] of handlers) {
        setMediaAction(mediaSession, action, null)
      }
    }
  }, [])

  React.useEffect(() => {
    const mediaSession = getMediaSession()
    if (!mediaSession) return
    const track = getTrack(currentId)
    if (!track || typeof MediaMetadata === "undefined") {
      mediaSession.metadata = null
      return
    }
    mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.artist,
      album: "Public Domain Lofi",
    })
  }, [currentId])

  React.useEffect(() => {
    const mediaSession = getMediaSession()
    if (!mediaSession) return
    mediaSession.playbackState =
      status === "playing"
        ? "playing"
        : status === "error" || status === "paused"
          ? "paused"
          : "none"
  }, [status])

  React.useEffect(() => {
    const mediaSession = getMediaSession()
    if (
      !mediaSession ||
      typeof mediaSession.setPositionState !== "function" ||
      !Number.isFinite(duration) ||
      duration <= 0
    ) {
      return
    }
    const position = Math.min(duration, Math.max(0, currentTime))
    try {
      mediaSession.setPositionState({
        duration,
        playbackRate: 1,
        position,
      })
    } catch {
      // Some environments reject position state updates before metadata loads.
    }
  }, [currentTime, duration])

  return null
}
