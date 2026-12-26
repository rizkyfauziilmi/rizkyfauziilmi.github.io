import * as React from "react"

import { useWifiConnected } from "@/hooks/use-wifi-connected"
import { musicEngine } from "@/lib/music/engine"
import { effectiveVolumeGain } from "@/lib/music/volume"
import { useMusicPlaybackStore } from "@/store/music-playback"
import { useMusicStore } from "@/store/music"
import { useSettingsStore } from "@/store/settings"

/** How often the engine position is persisted while playing. */
export const MUSIC_POSITION_SAVE_MS = 5000

/**
 * Mounts the single system-wide audio engine: wires engine events to the
 * playback store, syncs volume gain, saves position periodically and on page
 * hide, and pauses/cleans up when the shell unmounts. Renders nothing.
 */
export function MusicPlaybackHost() {
  const systemVolume = useSettingsStore((state) => state.volume)
  const playerVolume = useMusicStore((state) => state.playerVolume)
  const wifiConnected = useWifiConnected()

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

  return null
}
