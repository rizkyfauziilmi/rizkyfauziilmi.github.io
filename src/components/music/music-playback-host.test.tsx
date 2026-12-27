// @vitest-environment jsdom
import { act, render } from "@testing-library/react"

import {
  MUSIC_POSITION_SAVE_MS,
  MusicPlaybackHost,
} from "@/components/music/music-playback-host"
import { effectiveVolumeGain } from "@/lib/music/volume"
import { TRACKS } from "@/lib/music/tracks"
import type { MusicEngineListeners } from "@/lib/music/engine"
import { useMusicPlaybackStore } from "@/store/music-playback"
import { useMusicStore } from "@/store/music"
import { useSettingsStore } from "@/store/settings"

const engineMock = vi.hoisted(() => ({
  play: vi.fn(),
  pause: vi.fn(),
  seekTo: vi.fn(),
  getCurrentTime: vi.fn(),
  setGain: vi.fn(),
  getGain: vi.fn(() => 1),
  setListeners: vi.fn(),
  dispose: vi.fn(),
  getAudioGraph: vi.fn(() => null),
}))

vi.mock("@/lib/music/engine", () => ({ musicEngine: engineMock }))

const track = TRACKS[0]

function latestListeners(): MusicEngineListeners {
  const calls = engineMock.setListeners.mock.calls
  return calls[calls.length - 1]?.[0] as MusicEngineListeners
}

describe("MusicPlaybackHost", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
    engineMock.getCurrentTime.mockReturnValue(null)
    useMusicStore.setState({
      queue: [track.id],
      currentId: track.id,
      position: 12,
      playerVolume: 80,
    })
    useMusicPlaybackStore.setState({
      status: "paused",
      currentTime: 0,
      duration: 0,
      error: null,
    })
    useSettingsStore.setState({ volume: 66 })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("initializes playback, wires engine events, and syncs gain", () => {
    const { unmount } = render(<MusicPlaybackHost />)

    expect(useMusicPlaybackStore.getState()).toMatchObject({
      status: "paused",
      currentTime: 12,
      duration: track.duration,
      error: null,
    })
    expect(engineMock.setListeners).toHaveBeenCalledTimes(1)
    expect(engineMock.setGain).toHaveBeenCalledWith(effectiveVolumeGain(66, 80))

    const listeners = latestListeners()
    act(() => {
      listeners.onTimeUpdate?.(30, 200)
    })
    expect(useMusicPlaybackStore.getState()).toMatchObject({
      currentTime: 30,
      duration: 200,
    })

    act(() => {
      listeners.onError?.("Could not load this track.")
    })
    expect(useMusicPlaybackStore.getState()).toMatchObject({
      status: "error",
      error: "Could not load this track.",
    })

    useMusicStore.setState({ repeat: "full" })
    act(() => {
      listeners.onEnded?.()
    })
    expect(engineMock.play).toHaveBeenCalledWith(track.src, 0)

    unmount()
  })

  it("wraps single-track queues on ended by default", () => {
    useMusicStore.setState({
      queue: [track.id],
      currentId: track.id,
      repeat: "off",
    })
    useMusicPlaybackStore.setState({ status: "playing" })
    render(<MusicPlaybackHost />)
    const listeners = latestListeners()
    engineMock.play.mockClear()
    act(() => {
      listeners.onEnded?.()
    })
    expect(engineMock.play).toHaveBeenCalledWith(track.src, 0)
  })

  it("saves position on the interval only while playing and on pagehide", () => {
    useMusicPlaybackStore.setState({ status: "paused" })
    render(<MusicPlaybackHost />)
    engineMock.getCurrentTime.mockReturnValue(25)

    act(() => {
      vi.advanceTimersByTime(MUSIC_POSITION_SAVE_MS)
    })
    expect(useMusicStore.getState().position).toBe(12)

    act(() => {
      useMusicPlaybackStore.setState({ status: "playing" })
      vi.advanceTimersByTime(MUSIC_POSITION_SAVE_MS)
    })
    expect(useMusicStore.getState().position).toBe(25)

    act(() => {
      engineMock.getCurrentTime.mockReturnValue(40)
      window.dispatchEvent(new Event("pagehide"))
    })
    expect(useMusicStore.getState().position).toBe(40)
  })

  it("updates engine gain when system or player volume changes", () => {
    render(<MusicPlaybackHost />)
    engineMock.setGain.mockClear()

    act(() => {
      useSettingsStore.setState({ volume: 20 })
    })
    expect(engineMock.setGain).toHaveBeenLastCalledWith(
      effectiveVolumeGain(20, 80)
    )

    act(() => {
      useMusicStore.getState().setPlayerVolume(50)
    })
    expect(engineMock.setGain).toHaveBeenLastCalledWith(
      effectiveVolumeGain(20, 50)
    )
  })

  it("pauses active playback when Wi-Fi disconnects", () => {
    render(<MusicPlaybackHost />)
    engineMock.pause.mockClear()
    act(() => {
      engineMock.getCurrentTime.mockReturnValue(10)
      useMusicPlaybackStore.setState({ status: "playing", currentTime: 10 })
    })

    act(() => {
      useSettingsStore.setState({ wifi: false, wifiNetworkId: null })
    })
    expect(engineMock.pause).toHaveBeenCalledTimes(1)
    expect(useMusicPlaybackStore.getState().status).toBe("paused")
    expect(useMusicStore.getState().position).toBe(10)

    act(() => {
      useSettingsStore.setState({ wifi: true, wifiNetworkId: "kyranet" })
    })
    act(() => {
      useMusicPlaybackStore.setState({ status: "loading" })
    })
    act(() => {
      useSettingsStore.setState({ wifi: false, wifiNetworkId: null })
    })
    expect(engineMock.pause).toHaveBeenCalledTimes(2)

    act(() => {
      useSettingsStore.setState({ wifi: true, wifiNetworkId: "kyranet" })
      useMusicPlaybackStore.setState({ status: "paused" })
    })
    act(() => {
      useSettingsStore.setState({ wifi: false, wifiNetworkId: null })
    })
    expect(engineMock.pause).toHaveBeenCalledTimes(2)
  })

  it("publishes metadata, handlers, and position state to the Media Session API", () => {
    const handlers = new Map<string, ((details?: unknown) => void) | null>()
    const mediaSession = {
      metadata: null as MediaMetadata | null,
      playbackState: "none",
      setActionHandler: vi.fn(
        (action: string, handler: ((details?: unknown) => void) | null) => {
          handlers.set(action, handler)
        }
      ),
      setPositionState: vi.fn(),
    }
    const previousDescriptor = Object.getOwnPropertyDescriptor(
      navigator,
      "mediaSession"
    )
    Object.defineProperty(navigator, "mediaSession", {
      configurable: true,
      value: mediaSession,
    })
    vi.stubGlobal(
      "MediaMetadata",
      class {
        title: string
        artist: string
        album: string
        constructor(init: { title: string; artist: string; album: string }) {
          this.title = init.title
          this.artist = init.artist
          this.album = init.album
        }
      }
    )

    try {
      const { unmount } = render(<MusicPlaybackHost />)

      expect(mediaSession.metadata).toMatchObject({
        title: track.title,
        artist: track.artist,
      })
      expect(mediaSession.playbackState).toBe("paused")
      expect(mediaSession.setPositionState).toHaveBeenCalledWith({
        duration: track.duration,
        playbackRate: 1,
        position: 12,
      })

      act(() => {
        useMusicPlaybackStore.setState({ status: "playing", currentTime: 20 })
      })
      expect(mediaSession.playbackState).toBe("playing")
      expect(mediaSession.setPositionState).toHaveBeenLastCalledWith({
        duration: track.duration,
        playbackRate: 1,
        position: 20,
      })

      act(() => {
        handlers.get("seekto")?.({ seekTime: 44 })
      })
      expect(engineMock.seekTo).toHaveBeenLastCalledWith(44)
      engineMock.seekTo.mockClear()
      act(() => {
        handlers.get("seekto")?.({})
      })
      expect(engineMock.seekTo).not.toHaveBeenCalled()
      act(() => {
        handlers.get("seekforward")?.({})
      })
      expect(engineMock.seekTo).toHaveBeenLastCalledWith(54)
      act(() => {
        handlers.get("seekforward")?.({ seekOffset: 5 })
      })
      expect(engineMock.seekTo).toHaveBeenLastCalledWith(59)
      act(() => {
        handlers.get("seekbackward")?.({})
      })
      expect(engineMock.seekTo).toHaveBeenLastCalledWith(49)
      act(() => {
        handlers.get("seekbackward")?.({ seekOffset: 4 })
      })
      expect(engineMock.seekTo).toHaveBeenLastCalledWith(45)
      act(() => {
        handlers.get("pause")?.()
      })
      expect(engineMock.pause).toHaveBeenCalled()
      act(() => {
        handlers.get("play")?.()
      })
      expect(engineMock.play).toHaveBeenCalled()

      unmount()
      for (const action of ["play", "pause", "seekto"]) {
        expect(mediaSession.setActionHandler).toHaveBeenCalledWith(action, null)
      }

      // Missing MediaMetadata clears stale metadata instead of throwing.
      vi.stubGlobal("MediaMetadata", undefined)
      const { unmount: unmountWithoutMetadata } = render(<MusicPlaybackHost />)
      expect(mediaSession.metadata).toBeNull()
      unmountWithoutMetadata()
    } finally {
      vi.unstubAllGlobals()
      if (previousDescriptor) {
        Object.defineProperty(navigator, "mediaSession", previousDescriptor)
      } else {
        Reflect.deleteProperty(navigator, "mediaSession")
      }
    }
  })

  it("pauses, detaches listeners, and disposes on unmount", () => {
    const { unmount } = render(<MusicPlaybackHost />)
    engineMock.getCurrentTime.mockReturnValue(33)
    engineMock.pause.mockClear()
    unmount()

    expect(engineMock.pause).toHaveBeenCalledTimes(1)
    expect(engineMock.setListeners).toHaveBeenLastCalledWith({})
    expect(engineMock.dispose).toHaveBeenCalledTimes(1)
    expect(useMusicPlaybackStore.getState().status).toBe("paused")
    expect(useMusicStore.getState().position).toBe(33)

    // No pending timer or pagehide listener keeps saving after unmount.
    engineMock.getCurrentTime.mockReturnValue(99)
    act(() => {
      vi.advanceTimersByTime(MUSIC_POSITION_SAVE_MS * 2)
      window.dispatchEvent(new Event("pagehide"))
    })
    expect(useMusicStore.getState().position).toBe(33)
  })
})
