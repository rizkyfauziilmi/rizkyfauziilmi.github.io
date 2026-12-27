import {
  MUSIC_PLAYBACK_ERROR,
  MUSIC_PREVIOUS_RESTART_SECONDS,
  useMusicPlaybackStore,
} from "@/store/music-playback"
import { useMusicStore } from "@/store/music"
import { useSettingsStore } from "@/store/settings"
import { TRACKS, TRACK_IDS } from "@/lib/music/tracks"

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

const first = TRACKS[0]
const second = TRACKS[1]
const third = TRACKS[2]
const fourth = TRACKS[3]

async function flush() {
  await Promise.resolve()
  await Promise.resolve()
}

function deferred<T = void>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe("useMusicPlaybackStore", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    engineMock.play.mockResolvedValue(undefined)
    engineMock.getCurrentTime.mockReturnValue(null)
  })

  it("starts paused with clear state", () => {
    const state = useMusicPlaybackStore.getState()
    expect(state).toMatchObject({
      status: "paused",
      currentTime: 0,
      duration: 0,
      error: null,
    })
  })

  it("initializes from the persisted track and position", () => {
    useMusicStore.setState({ currentId: second.id, position: 12.345 })
    useMusicPlaybackStore.setState({
      status: "error",
      error: "old",
      duration: 5,
    })
    useMusicPlaybackStore.getState().initialize()
    expect(useMusicPlaybackStore.getState()).toMatchObject({
      status: "paused",
      currentTime: 12.35,
      duration: second.duration,
      error: null,
    })

    useMusicStore.setState({ currentId: "missing", position: 50 })
    useMusicPlaybackStore.getState().initialize()
    expect(useMusicPlaybackStore.getState()).toMatchObject({
      currentTime: 0,
      duration: 0,
    })
  })

  it("plays the current track, resetting a finished position", async () => {
    useMusicStore.setState({
      active: false,
      currentId: second.id,
      position: second.duration,
    })
    useMusicPlaybackStore.getState().play()
    expect(useMusicStore.getState().active).toBe(true)
    expect(useMusicStore.getState().position).toBe(0)
    expect(useMusicPlaybackStore.getState()).toMatchObject({
      status: "loading",
      currentTime: 0,
      duration: second.duration,
      error: null,
    })
    expect(engineMock.play).toHaveBeenCalledWith(second.src, 0)
    await flush()
    expect(useMusicPlaybackStore.getState().status).toBe("playing")

    useMusicStore.setState({ currentId: "missing" })
    engineMock.play.mockClear()
    useMusicPlaybackStore.getState().play()
    expect(engineMock.play).not.toHaveBeenCalled()
  })

  it("resumes from a mid-track position and handles sync and async failures", async () => {
    useMusicStore.setState({ currentId: second.id, position: 25.5 })
    useMusicPlaybackStore.getState().play()
    expect(engineMock.play).toHaveBeenLastCalledWith(second.src, 25.5)
    expect(useMusicPlaybackStore.getState().currentTime).toBe(25.5)
    await flush()
    expect(useMusicPlaybackStore.getState().status).toBe("playing")

    engineMock.play.mockImplementationOnce(() => {
      throw new Error("boom")
    })
    useMusicPlaybackStore.getState().play()
    await flush()
    expect(useMusicPlaybackStore.getState()).toMatchObject({
      status: "error",
      error: MUSIC_PLAYBACK_ERROR,
    })

    engineMock.play.mockRejectedValueOnce(new Error("network"))
    useMusicPlaybackStore.getState().play()
    await flush()
    expect(useMusicPlaybackStore.getState()).toMatchObject({
      status: "error",
      error: MUSIC_PLAYBACK_ERROR,
    })
  })

  it("ignores stale play resolutions and rejections", async () => {
    const pending = deferred()
    engineMock.play.mockReturnValueOnce(pending.promise)
    useMusicPlaybackStore.getState().play()
    expect(useMusicPlaybackStore.getState().status).toBe("loading")
    useMusicPlaybackStore.getState().pause()
    pending.resolve()
    await flush()
    expect(useMusicPlaybackStore.getState().status).toBe("paused")

    const failing = deferred()
    engineMock.play.mockReturnValueOnce(failing.promise)
    useMusicPlaybackStore.getState().play()
    useMusicPlaybackStore.getState().pause()
    failing.reject(new Error("late"))
    await flush()
    expect(useMusicPlaybackStore.getState()).toMatchObject({
      status: "paused",
      error: null,
    })
  })

  it("pauses using engine time and persists the clamped position", () => {
    useMusicStore.setState({ currentId: second.id, position: 0 })
    engineMock.getCurrentTime.mockReturnValue(33.333)
    useMusicPlaybackStore.getState().pause()
    expect(engineMock.pause).toHaveBeenCalled()
    expect(useMusicStore.getState().position).toBe(33.33)
    expect(useMusicPlaybackStore.getState()).toMatchObject({
      status: "paused",
      currentTime: 33.33,
    })

    engineMock.getCurrentTime.mockReturnValue(null)
    useMusicPlaybackStore.setState({ currentTime: 20, status: "playing" })
    useMusicPlaybackStore.getState().pause()
    expect(useMusicStore.getState().position).toBe(20)
    expect(useMusicPlaybackStore.getState().currentTime).toBe(20)

    useMusicStore.setState({ currentId: "missing" })
    useMusicPlaybackStore.setState({ currentTime: 50 })
    useMusicPlaybackStore.getState().pause()
    expect(useMusicPlaybackStore.getState().currentTime).toBe(0)
  })

  it("toggles play/pause across all statuses", async () => {
    useMusicPlaybackStore.setState({ status: "paused" })
    useMusicPlaybackStore.getState().togglePlay()
    expect(engineMock.play).toHaveBeenCalledTimes(1)
    await flush()

    useMusicPlaybackStore.setState({ status: "playing" })
    useMusicPlaybackStore.getState().togglePlay()
    expect(engineMock.pause).toHaveBeenCalledTimes(1)

    useMusicPlaybackStore.setState({ status: "loading" })
    useMusicPlaybackStore.getState().togglePlay()
    expect(engineMock.pause).toHaveBeenCalledTimes(2)

    useMusicPlaybackStore.setState({ status: "error", error: "old" })
    useMusicPlaybackStore.getState().togglePlay()
    expect(engineMock.play).toHaveBeenCalledTimes(2)
    await flush()
  })

  it("plays a specific track and ignores unknown ids", async () => {
    useMusicStore.setState({
      queue: [first.id],
      currentId: first.id,
    })
    useMusicPlaybackStore.getState().playTrack("unknown")
    expect(engineMock.play).not.toHaveBeenCalled()

    useMusicPlaybackStore.getState().playTrack(third.id)
    expect(useMusicStore.getState()).toMatchObject({
      currentId: third.id,
      position: 0,
      queue: [first.id, third.id],
    })
    expect(useMusicPlaybackStore.getState()).toMatchObject({
      currentTime: 0,
      duration: third.duration,
      error: null,
    })
    expect(engineMock.play).toHaveBeenLastCalledWith(third.src, 0)
    await flush()
    expect(useMusicPlaybackStore.getState().status).toBe("playing")
  })

  it("seeks within bounds and ignores unknown tracks", () => {
    useMusicStore.setState({ currentId: second.id, position: 0 })
    useMusicPlaybackStore.getState().seek(30.5)
    expect(engineMock.seekTo).toHaveBeenLastCalledWith(30.5)
    expect(useMusicStore.getState().position).toBe(30.5)
    expect(useMusicPlaybackStore.getState().currentTime).toBe(30.5)

    useMusicPlaybackStore.getState().seek(-5)
    expect(engineMock.seekTo).toHaveBeenLastCalledWith(0)
    expect(useMusicPlaybackStore.getState().currentTime).toBe(0)

    useMusicPlaybackStore.getState().seek(9999)
    expect(engineMock.seekTo).toHaveBeenLastCalledWith(second.duration)
    expect(useMusicPlaybackStore.getState().currentTime).toBe(second.duration)

    useMusicStore.setState({ currentId: "missing" })
    const calls = engineMock.seekTo.mock.calls.length
    useMusicPlaybackStore.getState().seek(10)
    expect(engineMock.seekTo).toHaveBeenCalledTimes(calls)
  })

  it("resets the Loop 1 marker when the repeat mode or track changes", () => {
    useMusicStore.setState({ repeat: "once" })
    useMusicPlaybackStore.setState({ repeatOnceConsumed: true })
    useMusicStore.getState().cycleRepeat()
    expect(useMusicStore.getState().repeat).toBe("full")
    expect(useMusicPlaybackStore.getState().repeatOnceConsumed).toBe(false)

    useMusicStore.setState({ repeat: "once" })
    useMusicPlaybackStore.setState({ repeatOnceConsumed: true })
    useMusicStore.getState().setCurrentTrack(second.id)
    expect(useMusicPlaybackStore.getState().repeatOnceConsumed).toBe(false)
  })

  it("moves to the next track, wraps at the end, and ignores repeat modes", async () => {
    useMusicStore.setState({
      queue: [first.id, second.id],
      currentId: first.id,
      repeat: "off",
      shuffle: false,
    })
    useMusicPlaybackStore.setState({ status: "playing", currentTime: 0 })
    useMusicPlaybackStore.getState().next()
    expect(useMusicStore.getState().currentId).toBe(second.id)
    expect(engineMock.play).toHaveBeenLastCalledWith(second.src, 0)
    await flush()
    expect(useMusicPlaybackStore.getState().status).toBe("playing")

    // Loading keeps autoplay and paused starts playback of the next track.
    useMusicStore.setState({ currentId: first.id })
    useMusicPlaybackStore.setState({ status: "loading" })
    useMusicPlaybackStore.getState().next()
    expect(useMusicStore.getState().currentId).toBe(second.id)
    expect(engineMock.play).toHaveBeenLastCalledWith(second.src, 0)
    await flush()

    useMusicStore.setState({ currentId: first.id })
    useMusicPlaybackStore.setState({ status: "paused" })
    engineMock.play.mockClear()
    useMusicPlaybackStore.getState().next()
    expect(useMusicStore.getState().currentId).toBe(second.id)
    expect(engineMock.play).toHaveBeenCalledWith(second.src, 0)
    await flush()
    expect(useMusicPlaybackStore.getState().status).toBe("playing")

    // At the end, next wraps to the first track even with repeat off.
    useMusicStore.setState({
      queue: [first.id, second.id],
      currentId: second.id,
      repeat: "off",
    })
    useMusicPlaybackStore.setState({
      status: "playing",
      currentTime: 80,
      error: "old",
    })
    engineMock.play.mockClear()
    engineMock.pause.mockClear()
    useMusicPlaybackStore.getState().next()
    expect(useMusicStore.getState().currentId).toBe(first.id)
    expect(useMusicStore.getState().position).toBe(0)
    expect(engineMock.play).toHaveBeenLastCalledWith(first.src, 0)
    expect(engineMock.pause).not.toHaveBeenCalled()
    await flush()
    expect(useMusicPlaybackStore.getState()).toMatchObject({
      status: "playing",
      error: null,
    })

    // Paused and loading states also wrap and start playback.
    useMusicStore.setState({ currentId: second.id, position: 42 })
    useMusicPlaybackStore.setState({ status: "paused", currentTime: 42 })
    engineMock.play.mockClear()
    useMusicPlaybackStore.getState().next()
    expect(useMusicStore.getState().currentId).toBe(first.id)
    expect(engineMock.play).toHaveBeenLastCalledWith(first.src, 0)
    await flush()
    expect(useMusicPlaybackStore.getState().status).toBe("playing")

    useMusicStore.setState({ currentId: second.id })
    useMusicPlaybackStore.setState({ status: "loading", currentTime: 0 })
    engineMock.play.mockClear()
    useMusicPlaybackStore.getState().next()
    expect(useMusicStore.getState().currentId).toBe(first.id)
    expect(engineMock.play).toHaveBeenLastCalledWith(first.src, 0)
    await flush()

    // A paused player with an empty queue ignores next without pausing.
    useMusicStore.setState({
      queue: [],
      currentId: first.id,
      repeat: "off",
      position: 12,
    })
    engineMock.pause.mockClear()
    useMusicPlaybackStore.setState({ status: "paused", currentTime: 12 })
    useMusicPlaybackStore.getState().next()
    expect(engineMock.pause).not.toHaveBeenCalled()
    expect(useMusicPlaybackStore.getState()).toMatchObject({
      status: "paused",
      currentTime: 12,
    })
    expect(useMusicStore.getState().position).toBe(12)

    // A loading player with an empty queue stops and resets once.
    useMusicPlaybackStore.setState({ status: "loading", currentTime: 5 })
    useMusicPlaybackStore.getState().next()
    expect(engineMock.pause).toHaveBeenCalledTimes(1)
    expect(useMusicPlaybackStore.getState()).toMatchObject({
      status: "paused",
      currentTime: 0,
    })
    expect(useMusicStore.getState().position).toBe(0)

    // Loop 1 and Loop full do not change manual next behavior.
    for (const repeat of ["once", "full"] as const) {
      useMusicStore.setState({
        queue: [first.id, second.id],
        currentId: second.id,
        repeat,
        shuffle: false,
      })
      useMusicPlaybackStore.setState({ status: "paused", currentTime: 0 })
      engineMock.play.mockClear()
      useMusicPlaybackStore.getState().next()
      expect(useMusicStore.getState().currentId).toBe(first.id)
      expect(engineMock.play).toHaveBeenLastCalledWith(first.src, 0)
      await flush()
    }

    // An unknown current track resumes from the queue start.
    useMusicStore.setState({
      queue: [first.id],
      currentId: "missing",
      repeat: "full",
      shuffle: true,
    })
    useMusicPlaybackStore.setState({ status: "playing", currentTime: 0 })
    engineMock.play.mockClear()
    useMusicPlaybackStore.getState().next()
    expect(useMusicStore.getState().currentId).toBe(first.id)
    expect(engineMock.play).toHaveBeenLastCalledWith(first.src, 0)
    await flush()

    // An empty queue stops and resets to the start.
    useMusicStore.setState({
      queue: [],
      currentId: first.id,
      repeat: "full",
      shuffle: false,
    })
    engineMock.pause.mockClear()
    useMusicPlaybackStore.setState({
      status: "playing",
      currentTime: 80,
      error: "old",
    })
    useMusicPlaybackStore.getState().next()
    expect(engineMock.pause).toHaveBeenCalled()
    expect(useMusicPlaybackStore.getState()).toMatchObject({
      status: "paused",
      currentTime: 0,
      error: null,
    })
    expect(useMusicStore.getState().position).toBe(0)
  })

  it("reshuffles shuffled wraps and loops Loop full without reshuffling", async () => {
    const random = vi.spyOn(Math, "random").mockReturnValue(0.999)
    const shuffled = [first.id, third.id, second.id, fourth.id]
    const original = [first.id, second.id, third.id, fourth.id]
    try {
      useMusicStore.setState({
        queue: original,
        currentId: fourth.id,
        repeat: "off",
        shuffle: true,
      })
      useMusicPlaybackStore.setState({ status: "playing", currentTime: 0 })
      engineMock.play.mockClear()
      useMusicPlaybackStore.getState().next()
      expect(useMusicStore.getState().queue).toEqual(shuffled)
      expect(useMusicStore.getState().currentId).toBe(first.id)
      expect(engineMock.play).toHaveBeenLastCalledWith(first.src, 0)
      await flush()

      // Natural endings wrap the same way and avoid repeating the last track.
      useMusicStore.setState({
        queue: original,
        currentId: fourth.id,
        repeat: "off",
        shuffle: true,
      })
      engineMock.play.mockClear()
      useMusicPlaybackStore.getState().handleEnded()
      expect(useMusicStore.getState().queue).toEqual(shuffled)
      expect(useMusicStore.getState().currentId).toBe(first.id)
      expect(engineMock.play).toHaveBeenLastCalledWith(first.src, 0)
      await flush()

      // Forward navigation inside the cycle keeps the shuffled order.
      engineMock.play.mockClear()
      useMusicPlaybackStore.setState({ status: "playing", currentTime: 0 })
      useMusicPlaybackStore.getState().next()
      expect(useMusicStore.getState().queue).toEqual(shuffled)
      expect(useMusicStore.getState().currentId).toBe(third.id)
      expect(engineMock.play).toHaveBeenLastCalledWith(third.src, 0)
      await flush()

      // Loop 1 replays once before reshuffling on the next natural ending.
      useMusicStore.setState({
        queue: original,
        currentId: fourth.id,
        repeat: "once",
        shuffle: true,
      })
      engineMock.play.mockClear()
      engineMock.seekTo.mockClear()
      useMusicPlaybackStore.setState({
        status: "playing",
        currentTime: 0,
        repeatOnceConsumed: false,
      })
      useMusicPlaybackStore.getState().handleEnded()
      expect(useMusicStore.getState()).toMatchObject({
        queue: original,
        currentId: fourth.id,
      })
      expect(useMusicPlaybackStore.getState().repeatOnceConsumed).toBe(true)
      expect(engineMock.seekTo).toHaveBeenLastCalledWith(0)
      expect(engineMock.play).toHaveBeenLastCalledWith(fourth.src, 0)
      await flush()

      engineMock.play.mockClear()
      useMusicPlaybackStore.getState().handleEnded()
      expect(useMusicStore.getState().queue).toEqual(shuffled)
      expect(useMusicStore.getState().currentId).toBe(first.id)
      expect(useMusicPlaybackStore.getState().repeatOnceConsumed).toBe(false)
      expect(engineMock.play).toHaveBeenLastCalledWith(first.src, 0)
      await flush()

      // Loop full repeats the current track without reshuffling.
      useMusicStore.setState({
        queue: original,
        currentId: fourth.id,
        repeat: "full",
        shuffle: true,
      })
      engineMock.play.mockClear()
      engineMock.seekTo.mockClear()
      useMusicPlaybackStore.setState({
        status: "playing",
        currentTime: 0,
        repeatOnceConsumed: true,
      })
      useMusicPlaybackStore.getState().handleEnded()
      expect(useMusicStore.getState().queue).toEqual(original)
      expect(useMusicStore.getState().currentId).toBe(fourth.id)
      expect(useMusicPlaybackStore.getState().repeatOnceConsumed).toBe(false)
      expect(engineMock.seekTo).toHaveBeenLastCalledWith(0)
      expect(engineMock.play).toHaveBeenLastCalledWith(fourth.src, 0)
      await flush()

      // Manual next still wraps and reshuffles in Loop full.
      engineMock.play.mockClear()
      useMusicPlaybackStore.getState().next()
      expect(useMusicStore.getState().queue).toEqual(shuffled)
      expect(useMusicStore.getState().currentId).toBe(first.id)
      expect(engineMock.play).toHaveBeenLastCalledWith(first.src, 0)
      await flush()
    } finally {
      random.mockRestore()
    }
  })

  it("navigates previous tracks, restarting the current track past the threshold", async () => {
    useMusicStore.setState({
      queue: [first.id, second.id],
      currentId: second.id,
      repeat: "off",
    })
    useMusicPlaybackStore.setState({ status: "paused", currentTime: 0 })
    useMusicPlaybackStore.getState().previous()
    expect(useMusicStore.getState().currentId).toBe(first.id)
    expect(engineMock.play).toHaveBeenLastCalledWith(first.src, 0)
    await flush()
    expect(useMusicPlaybackStore.getState().status).toBe("playing")

    // Past the restart threshold, previous restarts the current track.
    engineMock.seekTo.mockClear()
    engineMock.play.mockClear()
    useMusicStore.setState({ currentId: second.id, position: 20 })
    useMusicPlaybackStore.setState({
      status: "playing",
      currentTime: MUSIC_PREVIOUS_RESTART_SECONDS + 1,
    })
    useMusicPlaybackStore.getState().previous()
    expect(useMusicStore.getState().currentId).toBe(second.id)
    expect(engineMock.seekTo).toHaveBeenLastCalledWith(0)
    expect(useMusicStore.getState().position).toBe(0)
    expect(useMusicPlaybackStore.getState().currentTime).toBe(0)
    expect(engineMock.play).not.toHaveBeenCalled()

    // Engine time takes precedence and a paused restart resumes playback.
    engineMock.getCurrentTime.mockReturnValue(MUSIC_PREVIOUS_RESTART_SECONDS)
    engineMock.play.mockClear()
    useMusicPlaybackStore.setState({ status: "paused", currentTime: 0 })
    useMusicPlaybackStore.getState().previous()
    expect(useMusicStore.getState().currentId).toBe(second.id)
    expect(engineMock.play).toHaveBeenCalledWith(second.src, 0)
    await flush()
    engineMock.getCurrentTime.mockReturnValue(null)

    // Loading status restarts without issuing a duplicate play request.
    engineMock.play.mockClear()
    useMusicPlaybackStore.setState({ status: "loading", currentTime: 5 })
    useMusicPlaybackStore.getState().previous()
    expect(engineMock.play).not.toHaveBeenCalled()

    // Below the threshold, previous goes to the previous queue track.
    engineMock.play.mockClear()
    useMusicPlaybackStore.setState({ status: "paused", currentTime: 2 })
    useMusicPlaybackStore.getState().previous()
    expect(useMusicStore.getState().currentId).toBe(first.id)
    expect(engineMock.play).toHaveBeenCalledWith(first.src, 0)
    await flush()

    // Empty queues keep the current track and restart it.
    useMusicStore.setState({ queue: [], currentId: second.id })
    useMusicPlaybackStore.setState({ status: "paused", currentTime: 0 })
    engineMock.play.mockClear()
    useMusicPlaybackStore.getState().previous()
    expect(engineMock.seekTo).toHaveBeenLastCalledWith(0)
    expect(useMusicPlaybackStore.getState()).toMatchObject({
      currentTime: 0,
      error: null,
    })
    expect(useMusicStore.getState().position).toBe(0)
    expect(engineMock.play).toHaveBeenCalledWith(second.src, 0)
    await flush()

    // While active, restarting the current track does not start another play.
    engineMock.play.mockClear()
    useMusicPlaybackStore.setState({ status: "playing", currentTime: 0 })
    useMusicPlaybackStore.getState().previous()
    expect(engineMock.seekTo).toHaveBeenLastCalledWith(0)
    expect(engineMock.play).not.toHaveBeenCalled()

    // At the first track, previous wraps to the last track by default.
    useMusicStore.setState({
      queue: [first.id, second.id],
      currentId: first.id,
      repeat: "off",
    })
    useMusicPlaybackStore.setState({ status: "playing", currentTime: 0 })
    engineMock.play.mockClear()
    useMusicPlaybackStore.getState().previous()
    expect(useMusicStore.getState().currentId).toBe(second.id)
    expect(engineMock.play).toHaveBeenCalledWith(second.src, 0)
    await flush()

    // Manual previous wraps regardless of Loop 1 or Loop full.
    for (const repeat of ["once", "full"] as const) {
      useMusicStore.setState({ currentId: first.id, repeat })
      useMusicPlaybackStore.setState({ status: "paused", currentTime: 0 })
      engineMock.play.mockClear()
      useMusicPlaybackStore.getState().previous()
      expect(useMusicStore.getState().currentId).toBe(second.id)
      expect(engineMock.play).toHaveBeenCalledWith(second.src, 0)
      await flush()
    }

    // Shuffled order is followed for previous navigation.
    useMusicStore.setState({
      queue: [second.id, first.id],
      currentId: first.id,
      repeat: "off",
      shuffle: true,
    })
    useMusicPlaybackStore.setState({ status: "paused", currentTime: 0 })
    engineMock.play.mockClear()
    useMusicPlaybackStore.getState().previous()
    expect(useMusicStore.getState().currentId).toBe(second.id)
    expect(engineMock.play).toHaveBeenCalledWith(second.src, 0)
    await flush()

    // Unknown tracks are ignored safely.
    useMusicStore.setState({ queue: ["missing"], currentId: "other" })
    useMusicPlaybackStore.setState({ status: "paused", currentTime: 0 })
    engineMock.play.mockClear()
    useMusicPlaybackStore.getState().previous()
    expect(engineMock.play).not.toHaveBeenCalled()
    expect(useMusicPlaybackStore.getState().status).toBe("paused")
  })

  it("handles time updates, invalid values, and repeated snapshots", () => {
    useMusicPlaybackStore.getState().handleTimeUpdate(Number.NaN, undefined)
    expect(useMusicPlaybackStore.getState()).toMatchObject({
      currentTime: 0,
      duration: 0,
    })

    useMusicPlaybackStore.getState().handleTimeUpdate(5, 100)
    expect(useMusicPlaybackStore.getState()).toMatchObject({
      currentTime: 5,
      duration: 100,
    })
    // Identical updates are ignored.
    useMusicPlaybackStore.getState().handleTimeUpdate(5, 100)
    expect(useMusicPlaybackStore.getState().currentTime).toBe(5)

    useMusicPlaybackStore.getState().handleTimeUpdate(-3, 0)
    expect(useMusicPlaybackStore.getState()).toMatchObject({
      currentTime: 0,
      duration: 100,
    })
    useMusicPlaybackStore.getState().handleTimeUpdate(6, Number.NaN)
    expect(useMusicPlaybackStore.getState()).toMatchObject({
      currentTime: 6,
      duration: 100,
    })
  })

  it("handles natural endings for Loop full, Loop 1, default wrap, and empty queues", async () => {
    // Loop full repeats the same track without advancing.
    useMusicStore.setState({
      queue: [first.id, second.id],
      currentId: first.id,
      repeat: "full",
      shuffle: false,
    })
    useMusicStore.getState().setPosition(20)
    useMusicPlaybackStore.setState({ currentTime: 20 })
    engineMock.seekTo.mockClear()
    engineMock.play.mockClear()
    useMusicPlaybackStore.getState().handleEnded()
    expect(engineMock.seekTo).toHaveBeenLastCalledWith(0)
    expect(useMusicStore.getState().position).toBe(0)
    expect(engineMock.play).toHaveBeenLastCalledWith(first.src, 0)
    await flush()
    expect(useMusicPlaybackStore.getState().status).toBe("playing")
    useMusicPlaybackStore.getState().handleEnded()
    expect(useMusicStore.getState().currentId).toBe(first.id)
    expect(engineMock.play).toHaveBeenLastCalledWith(first.src, 0)
    await flush()

    // Loop 1 replays the current track once before advancing.
    useMusicStore.setState({
      queue: [first.id, second.id],
      currentId: first.id,
      repeat: "once",
    })
    useMusicPlaybackStore.setState({ repeatOnceConsumed: false })
    useMusicPlaybackStore.getState().handleEnded()
    expect(useMusicStore.getState().currentId).toBe(first.id)
    expect(useMusicPlaybackStore.getState().repeatOnceConsumed).toBe(true)
    expect(engineMock.play).toHaveBeenLastCalledWith(first.src, 0)
    await flush()

    engineMock.play.mockClear()
    useMusicPlaybackStore.getState().handleEnded()
    expect(useMusicStore.getState().currentId).toBe(second.id)
    expect(useMusicPlaybackStore.getState().repeatOnceConsumed).toBe(false)
    expect(engineMock.play).toHaveBeenLastCalledWith(second.src, 0)
    await flush()

    // Default playback wraps from the last track back to the first.
    useMusicStore.setState({
      queue: [first.id, second.id],
      currentId: second.id,
      repeat: "off",
    })
    engineMock.play.mockClear()
    useMusicPlaybackStore.getState().handleEnded()
    expect(useMusicStore.getState().currentId).toBe(first.id)
    expect(engineMock.play).toHaveBeenLastCalledWith(first.src, 0)
    await flush()

    // Loop 1 on the last track replays once, then wraps to the first.
    useMusicStore.setState({
      queue: [first.id, second.id],
      currentId: second.id,
      repeat: "once",
    })
    useMusicPlaybackStore.setState({ repeatOnceConsumed: false })
    engineMock.play.mockClear()
    useMusicPlaybackStore.getState().handleEnded()
    expect(useMusicStore.getState().currentId).toBe(second.id)
    expect(useMusicPlaybackStore.getState().repeatOnceConsumed).toBe(true)
    await flush()
    useMusicPlaybackStore.getState().handleEnded()
    expect(useMusicStore.getState().currentId).toBe(first.id)
    expect(useMusicPlaybackStore.getState().repeatOnceConsumed).toBe(false)
    await flush()

    // An empty queue stops and resets at the end.
    useMusicStore.setState({ queue: [], currentId: first.id, repeat: "off" })
    engineMock.pause.mockClear()
    useMusicPlaybackStore.setState({ status: "playing", currentTime: 0 })
    useMusicPlaybackStore.getState().handleEnded()
    expect(engineMock.pause).toHaveBeenCalled()
    expect(useMusicPlaybackStore.getState()).toMatchObject({
      status: "paused",
      currentTime: 0,
    })
    expect(useMusicStore.getState().position).toBe(0)
  })

  it("blocks playback actions while Wi-Fi is disconnected", () => {
    useSettingsStore.setState({ wifi: false, wifiNetworkId: null })
    useMusicStore.setState({
      queue: [first.id, second.id],
      currentId: first.id,
      position: 5,
      active: true,
    })
    useMusicPlaybackStore.setState({
      status: "paused",
      currentTime: 5,
      duration: first.duration,
    })

    const playback = useMusicPlaybackStore.getState()
    playback.play()
    playback.playTrack(second.id)
    playback.togglePlay()
    playback.next()
    playback.previous()
    playback.seek(20)

    expect(engineMock.play).not.toHaveBeenCalled()
    expect(engineMock.seekTo).not.toHaveBeenCalled()
    expect(useMusicStore.getState().position).toBe(5)
    expect(useMusicPlaybackStore.getState().currentTime).toBe(5)
    expect(useMusicStore.getState().currentId).toBe(first.id)
    expect(useMusicPlaybackStore.getState()).toMatchObject({
      status: "paused",
      currentTime: 5,
    })

    // Natural endings stop at the end instead of advancing while offline.
    useMusicPlaybackStore.setState({
      status: "playing",
      currentTime: first.duration,
    })
    useMusicPlaybackStore.getState().handleEnded()
    expect(useMusicPlaybackStore.getState()).toMatchObject({
      status: "paused",
      currentTime: 0,
    })
    expect(useMusicStore.getState().position).toBe(0)

    // Pausing an already-playing track still works offline.
    useMusicStore.setState({ position: 5 })
    engineMock.getCurrentTime.mockReturnValue(20)
    useMusicPlaybackStore.setState({ status: "playing", currentTime: 20 })
    useMusicPlaybackStore.getState().togglePlay()
    expect(useMusicPlaybackStore.getState().status).toBe("paused")
    expect(useMusicStore.getState().position).toBe(20)
  })

  it("reports engine errors and persists positions", async () => {
    const pending = deferred()
    engineMock.play.mockReturnValueOnce(pending.promise)
    useMusicPlaybackStore.getState().play()
    useMusicPlaybackStore.getState().handleEngineError("broken")
    expect(useMusicPlaybackStore.getState()).toMatchObject({
      status: "error",
      error: "broken",
    })
    pending.resolve()
    await flush()
    expect(useMusicPlaybackStore.getState().status).toBe("error")

    useMusicStore.setState({ currentId: "missing" })
    useMusicPlaybackStore.getState().persistPosition()
    expect(useMusicStore.getState().position).toBe(0)

    useMusicStore.setState({ currentId: second.id, position: 0 })
    engineMock.getCurrentTime.mockReturnValue(12.345)
    useMusicPlaybackStore.getState().persistPosition()
    expect(useMusicStore.getState().position).toBe(12.35)

    engineMock.getCurrentTime.mockReturnValue(null)
    useMusicPlaybackStore.setState({ currentTime: 15 })
    useMusicPlaybackStore.getState().persistPosition()
    expect(useMusicStore.getState().position).toBe(15)

    engineMock.getCurrentTime.mockReturnValue(9999)
    useMusicPlaybackStore.getState().persistPosition()
    expect(useMusicStore.getState().position).toBe(second.duration)
  })

  it("stops and resets playback while keeping music preferences", async () => {
    useMusicStore.setState({
      queue: [second.id, third.id],
      currentId: third.id,
      position: 42,
      shuffle: true,
      repeat: "full",
      playerVolume: 30,
    })
    useMusicPlaybackStore.setState({
      status: "playing",
      currentTime: 42,
      duration: 180,
      error: "old",
      repeatOnceConsumed: true,
    })
    const pending = deferred()
    engineMock.play.mockReturnValueOnce(pending.promise)
    useMusicPlaybackStore.getState().stopAndReset()
    expect(engineMock.pause).toHaveBeenCalled()
    expect(useMusicStore.getState()).toMatchObject({
      queue: TRACK_IDS,
      currentId: first.id,
      position: 0,
      shuffle: false,
      repeat: "off",
      playerVolume: 30,
    })
    expect(useMusicStore.getState()).not.toHaveProperty("repeatOnceConsumed")
    expect(useMusicPlaybackStore.getState()).toMatchObject({
      status: "paused",
      currentTime: 0,
      duration: first.duration,
      error: null,
      repeatOnceConsumed: false,
    })
    pending.resolve()
    await flush()
    expect(useMusicPlaybackStore.getState().status).toBe("paused")
  })
})
